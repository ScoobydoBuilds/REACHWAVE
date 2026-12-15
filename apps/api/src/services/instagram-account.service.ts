import { prisma } from "../lib/prisma.js";
import { encryptToken, decryptToken } from "../lib/crypto.js";
import { reconcileUserPlanEntitlement } from "../lib/plan-entitlement.js";
import { metaOAuthService } from "./meta-oauth.service.js";

export class InstagramAccountService {
  /**
   * Completes the OAuth callback for Meta's Unified Login (Instagram-only, no Facebook Page required):
   * 1. Verifies signed CSRF state and single-use nonce.
   * 2. Exchanges authorization code for Business Integration System User Access Token (graph.facebook.com).
   * 3. Queries /me/assigned_instagram_accounts to discover authorized Instagram Professional accounts.
   * 4. Encrypts access token using AES-256-GCM.
   * 5. Subscribes each account to comments webhooks via POST /{ig_user_id}/subscribed_apps.
   * 6. Upserts InstagramAccount records in PostgreSQL.
   */
  async handleOAuthCallback(code: string, state: string) {
    // 1. Verify tamper-proof state and extract authenticated userId + single-use nonce
    const { userId, nonce, expiresAt } = metaOAuthService.verifyOAuthState(state);

    // 1b. Enforce single-use nonce persistently across replicas and restarts
    try {
      await prisma.oAuthStateNonce.create({
        data: {
          nonce,
          expiresAt: new Date(expiresAt),
        },
      });
    } catch (nonceErr: any) {
      if (nonceErr?.code === "P2002") {
        throw new Error("OAuth state has already been used (replay detected)");
      }
      throw nonceErr;
    }

    // Best-effort cleanup of expired nonces without blocking the OAuth flow
    void prisma.oAuthStateNonce
      .deleteMany({ where: { expiresAt: { lt: new Date() } } })
      .catch(() => {});

    // 2. Verify target user exists
    let user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("Target user account not found in database");
    }

    user = await reconcileUserPlanEntitlement(user);

    if (user.isSuspended) {
      const suspendedErr = new Error("Forbidden: Your account has been suspended");
      (suspendedErr as any).statusCode = 403;
      throw suspendedErr;
    }

    const systemFlags = await prisma.systemSetting.findMany({
      where: { key: { in: ["maintenanceMode", "allowNewIgConnections"] } },
    });
    const flagMap = new Map(systemFlags.map((f) => [f.key, f.value]));
    if (flagMap.get("maintenanceMode") === "true" || flagMap.get("allowNewIgConnections") === "false") {
      const maintErr = new Error(
        "New Instagram connections are temporarily paused by platform administration."
      );
      (maintErr as any).statusCode = 503;
      throw maintErr;
    }

    // 3. Exchange authorization code for System User Access Token
    const tokenResponse = await metaOAuthService.exchangeCodeForToken(code);

    // 4. Discover assigned Instagram Professional accounts (no Facebook Page required)
    const igAccounts = await metaOAuthService.getAssignedInstagramAccounts(
      tokenResponse.accessToken
    );

    if (igAccounts.length === 0) {
      throw new Error(
        "No Instagram Professional accounts were granted during Meta Unified Login authorization."
      );
    }

    const incomingIgIds = igAccounts.map((a) => a.id);

    // 4a. Block cross-tenant takeover if any incoming instagramId is already owned by another Reachwave user
    const existingMatches = await prisma.instagramAccount.findMany({
      where: { instagramId: { in: incomingIgIds } },
      select: { instagramId: true, userId: true },
    });

    const conflictingMatch = existingMatches.find((row) => row.userId !== userId);
    if (conflictingMatch) {
      const conflictError = new Error(
        "Conflict: This Instagram account is already connected to another Reachwave user."
      );
      (conflictError as any).statusCode = 409;
      throw conflictError;
    }

    // 4b. Enforce planTier account limits (STARTER = 1, PRO = 5)
    const existingUserAccounts = await prisma.instagramAccount.findMany({
      where: { userId },
      select: { instagramId: true },
    });
    const combinedDistinctIds = new Set<string>([
      ...existingUserAccounts.map((a) => a.instagramId),
      ...incomingIgIds,
    ]);
    const maxAccounts = user.planTier === "PRO" ? 5 : 1;
    if (combinedDistinctIds.size > maxAccounts) {
      const limitError = new Error(
        `Plan limit reached: ${user.planTier} plan allows up to ${maxAccounts} Instagram account(s).`
      );
      (limitError as any).statusCode = 403;
      throw limitError;
    }

    // System User Access Tokens typically do not expire unless expires_in is explicitly returned
    const tokenExpiresAt = tokenResponse.expiresIn
      ? new Date(Date.now() + tokenResponse.expiresIn * 1000)
      : null;

    // 5. Encrypt access token using AES-256-GCM
    const encryptedToken = encryptToken(tokenResponse.accessToken);

    const savedAccounts = [];

    for (const igAccount of igAccounts) {
      // 6. Subscribe account to webhooks at the account level
      const subResult = await metaOAuthService.subscribeAccountToWebhooks(
        igAccount.id,
        tokenResponse.accessToken
      );

      // 7. Upsert authorized account and webhook subscription tracking
      const saved = await prisma.instagramAccount.upsert({
        where: {
          instagramId: igAccount.id,
        },
        create: {
          userId,
          instagramId: igAccount.id,
          appScopedId: null,
          username: igAccount.username,
          profilePictureUrl: igAccount.profilePictureUrl ?? null,
          accessTokenEncrypted: encryptedToken,
          tokenExpiresAt,
          webhookSubscribed: subResult.success,
          webhookSetupError: subResult.success
            ? null
            : subResult.error || "Subscription request failed",
          isActive: true,
        },
        update: {
          userId,
          appScopedId: null,
          username: igAccount.username,
          profilePictureUrl: igAccount.profilePictureUrl ?? null,
          accessTokenEncrypted: encryptedToken,
          tokenExpiresAt,
          webhookSubscribed: subResult.success,
          webhookSetupError: subResult.success
            ? null
            : subResult.error || "Subscription request failed",
          isActive: true,
        },
        select: {
          id: true,
          instagramId: true,
          appScopedId: true,
          username: true,
          profilePictureUrl: true,
          tokenExpiresAt: true,
          webhookSubscribed: true,
          webhookSetupError: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      savedAccounts.push(saved);
    }

    return {
      userId,
      accounts: savedAccounts,
    };
  }

  /**
   * Verifies that the stored Unified Login access token is still active and assigned to this Instagram account.
   * Business Integration System User Access Tokens are non-expiring and do not use ig_refresh_token.
   */
  async refreshToken(userId: string, accountId: string) {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
    });

    if (!account) {
      throw new Error("Instagram account not found or not owned by authenticated user");
    }

    if (!account.accessTokenEncrypted) {
      throw new Error("Cannot verify token: no encrypted access token stored for this account");
    }

    const plainToken = decryptToken(account.accessTokenEncrypted);

    // Validate token & asset assignment via Unified Login endpoint
    const assigned = await metaOAuthService.getAssignedInstagramAccounts(plainToken);
    const matchingAccount = assigned.find((a) => a.id === account.instagramId);

    if (!matchingAccount) {
      throw new Error(
        "Instagram account authorization is no longer active. Please reconnect your Instagram account."
      );
    }

    const updated = await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        username: matchingAccount.username,
        profilePictureUrl: matchingAccount.profilePictureUrl ?? account.profilePictureUrl,
        isActive: true,
      },
      select: {
        id: true,
        instagramId: true,
        appScopedId: true,
        username: true,
        tokenExpiresAt: true,
        webhookSubscribed: true,
        webhookSetupError: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return updated;
  }

  /**
   * Retries subscribing the connected Instagram account to webhooks at the account level.
   * Decrypts the stored access token and invokes Meta's POST /{ig_user_id}/subscribed_apps.
   */
  async retryWebhookSubscription(userId: string, accountId: string) {
    const account = await prisma.instagramAccount.findFirst({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new Error("Instagram account not found or not owned by authenticated user");
    }

    if (!account.accessTokenEncrypted) {
      throw new Error("Cannot subscribe webhooks: no access token stored for this account");
    }

    const plainToken = decryptToken(account.accessTokenEncrypted);
    const subResult = await metaOAuthService.subscribeAccountToWebhooks(
      account.instagramId,
      plainToken
    );

    const updated = await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        webhookSubscribed: subResult.success,
        webhookSetupError: subResult.success
          ? null
          : subResult.error || "Subscription request failed",
      },
      select: {
        id: true,
        instagramId: true,
        appScopedId: true,
        username: true,
        webhookSubscribed: true,
        webhookSetupError: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return {
      success: subResult.success,
      account: updated,
      error: subResult.error,
    };
  }

  /**
   * Lists all Instagram accounts connected by the authenticated user.
   * Redacts and excludes all access tokens.
   */
  async listAccounts(userId: string) {
    const accounts = await prisma.instagramAccount.findMany({
      where: { userId },
      select: {
        id: true,
        instagramId: true,
        appScopedId: true,
        username: true,
        profilePictureUrl: true,
        tokenExpiresAt: true,
        webhookSubscribed: true,
        webhookSetupError: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            automationRules: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return accounts;
  }

  /**
   * Retrieves a single Instagram account owned by the user.
   */
  async getAccount(userId: string, accountId: string) {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
      select: {
        id: true,
        instagramId: true,
        appScopedId: true,
        username: true,
        profilePictureUrl: true,
        tokenExpiresAt: true,
        webhookSubscribed: true,
        webhookSetupError: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            automationRules: true,
          },
        },
      },
    });

    return account;
  }

  /**
   * Disconnects and deletes an Instagram account belonging to the user.
   * Cascade delete automatically cleans up associated automation rules and executions.
   */
  async disconnectAccount(userId: string, accountId: string): Promise<boolean> {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
      select: { id: true },
    });

    if (!account) {
      return false;
    }

    await prisma.instagramAccount.delete({
      where: { id: accountId },
    });

    return true;
  }

  /**
   * Generates a reconnection authorization URL for an existing account.
   */
  async getReconnectUrl(userId: string, accountId: string) {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
      select: { id: true, username: true },
    });

    if (!account) {
      return null;
    }

    const { url, state } = metaOAuthService.getAuthorizationUrl(userId);
    return {
      accountId: account.id,
      username: account.username,
      authUrl: url,
      state,
    };
  }

  /**
   * Lists recent Instagram posts and reels for a connected account owned by the user.
   */
  async listAccountMedia(
    userId: string,
    accountId: string,
    options?: { limit?: number; after?: string }
  ) {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
      select: {
        id: true,
        instagramId: true,
        accessTokenEncrypted: true,
      },
    });

    if (!account) {
      const error = new Error(
        "Instagram account not found or not owned by authenticated user"
      );
      (error as any).statusCode = 404;
      throw error;
    }

    if (!account.accessTokenEncrypted) {
      const error = new Error(
        "No access token stored for this Instagram account. Please reconnect."
      );
      (error as any).statusCode = 400;
      throw error;
    }

    const plainToken = decryptToken(account.accessTokenEncrypted);
    return metaOAuthService.getInstagramMedia(account.instagramId, plainToken, options);
  }
}

export const instagramAccountService = new InstagramAccountService();
