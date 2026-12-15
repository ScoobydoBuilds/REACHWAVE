import crypto from "node:crypto";

export interface MetaTokenResponse {
  accessToken: string;
  tokenType?: string;
  expiresIn?: number; // Omitted for non-expiring Business Integration System User Access Tokens
}

export interface MetaInstagramAccount {
  id: string; // Instagram Professional Account ID (matches webhook entry.id)
  username: string;
  name?: string;
  profilePictureUrl?: string;
}

export interface MetaInstagramMediaItem {
  id: string;
  caption: string | null;
  mediaType: string;
  mediaProductType: string | null;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string | null;
  timestamp: string | null;
}

export interface MetaInstagramMediaResponse {
  items: MetaInstagramMediaItem[];
  nextCursor: string | null;
}

export interface OAuthStatePayload {
  userId: string;
  nonce: string;
  expiresAt: number;
}

export class PrivateReplyError extends Error {
  public readonly isUncertainDelivery: boolean;
  public readonly isDefiniteFailure: boolean;
  public readonly isRateLimit: boolean;
  public readonly status?: number;
  public readonly code?: number | string;

  constructor(
    message: string,
    options: {
      isUncertainDelivery?: boolean;
      isDefiniteFailure?: boolean;
      isRateLimit?: boolean;
      status?: number;
      code?: number | string;
    }
  ) {
    super(message);
    this.name = "PrivateReplyError";
    this.isUncertainDelivery = Boolean(options.isUncertainDelivery);
    this.isDefiniteFailure = Boolean(options.isDefiniteFailure);
    this.isRateLimit = Boolean(options.isRateLimit);
    this.status = options.status;
    this.code = options.code;
  }
}

/**
 * Service implementing Meta's Unified Login (Facebook Login for Business)
 * for Instagram-only Professional account connections via graph.facebook.com.
 */
export class MetaOAuthService {
  // Fast in-memory cache of recently consumed nonces (bounded to avoid O(N) DoS;
  // multi-instance persistence is enforced in PostgreSQL via OAuthStateNonce).
  private static readonly MAX_IN_MEMORY_NONCES = 2000;
  private consumedNonces: Map<string, number> = new Map();

  public getAppId(): string {
    const appId = process.env.META_APP_ID;
    if (!appId) {
      throw new Error("Missing required environment variable: META_APP_ID");
    }
    return appId.trim();
  }

  private getAppSecret(): string {
    const secret = process.env.META_APP_SECRET;
    if (!secret) {
      throw new Error("Missing required environment variable: META_APP_SECRET");
    }
    return secret.trim();
  }

  public getApiVersion(): string {
    const version = process.env.META_GRAPH_API_VERSION || "v27.0";
    return version.trim().startsWith("v") ? version.trim() : `v${version.trim()}`;
  }

  public getLoginConfigId(): string {
    const configId = process.env.META_LOGIN_CONFIG_ID;
    if (!configId) {
      throw new Error("Missing required environment variable: META_LOGIN_CONFIG_ID");
    }
    return configId.trim();
  }

  public getRedirectUri(): string {
    const redirectUri =
      process.env.META_REDIRECT_URI ||
      `http://localhost:${process.env.PORT || 5000}/api/instagram/callback`;
    return redirectUri.trim();
  }

  private getStateSecret(): string {
    const secret = process.env.META_APP_SECRET || process.env.TOKEN_ENCRYPTION_KEY;
    if (secret) {
      return secret.trim();
    }
    if (process.env.NODE_ENV === "test") {
      return "looply_oauth_state_signing_key_test_default";
    }
    throw new Error(
      "Missing required environment variable for OAuth state signing: META_APP_SECRET or TOKEN_ENCRYPTION_KEY"
    );
  }

  private pruneExpiredNonces(): void {
    const now = Date.now();
    for (const [nonce, expiresAt] of this.consumedNonces.entries()) {
      if (expiresAt < now) {
        this.consumedNonces.delete(nonce);
      }
    }
  }

  /**
   * Clears consumed nonces (used for unit/integration testing environments).
   */
  public clearConsumedNoncesForTesting(): void {
    this.consumedNonces.clear();
  }

  /**
   * Generates a tamper-proof, time-bounded CSRF state string containing the user ID.
   * Format: `${base64urlPayload}.${hmacSignatureHex}`
   */
  public generateOAuthState(userId: string, ttlMs: number = 10 * 60 * 1000): string {
    const payload: OAuthStatePayload = {
      userId,
      nonce: crypto.randomBytes(16).toString("hex"),
      expiresAt: Date.now() + ttlMs,
    };

    const payloadJson = JSON.stringify(payload);
    const encodedPayload = Buffer.from(payloadJson, "utf8").toString("base64url");

    const signature = crypto
      .createHmac("sha256", this.getStateSecret())
      .update(encodedPayload)
      .digest("hex");

    return `${encodedPayload}.${signature}`;
  }

  /**
   * Validates state signature and expiry, enforces single-use nonce consumption (replay protection),
   * and returns the verified user ID.
   */
  public verifyOAuthState(stateString: string): {
    userId: string;
    nonce: string;
    expiresAt: number;
  } {
    if (!stateString || typeof stateString !== "string") {
      throw new Error("Invalid OAuth state: state parameter is missing");
    }

    const parts = stateString.split(".");
    if (parts.length !== 2) {
      throw new Error("Invalid OAuth state format");
    }

    const [encodedPayload, providedSignature] = parts;

    // 1. Verify HMAC signature in constant time
    const expectedSignature = crypto
      .createHmac("sha256", this.getStateSecret())
      .update(encodedPayload)
      .digest("hex");

    const providedBuf = Buffer.from(providedSignature, "hex");
    const expectedBuf = Buffer.from(expectedSignature, "hex");

    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      throw new Error("Invalid OAuth state: signature verification failed (possible CSRF)");
    }

    // 2. Decode and parse payload
    let payload: OAuthStatePayload;
    try {
      const decodedJson = Buffer.from(encodedPayload, "base64url").toString("utf8");
      payload = JSON.parse(decodedJson);
    } catch {
      throw new Error("Invalid OAuth state: corrupted payload");
    }

    if (!payload.userId || !payload.nonce || !payload.expiresAt) {
      throw new Error("Invalid OAuth state: incomplete payload");
    }

    // 3. Verify expiry
    if (Date.now() > payload.expiresAt) {
      throw new Error("OAuth state has expired. Please initiate connection again.");
    }

    // 4. Enforce Single-Use Nonce (Replay Attack Prevention)
    if (this.consumedNonces.has(payload.nonce)) {
      throw new Error("OAuth state has already been used (replay detected)");
    }

    // Mark nonce as consumed in bounded memory cache (O(1) oldest eviction if still above cap)
    this.consumedNonces.set(payload.nonce, payload.expiresAt);
    if (this.consumedNonces.size > MetaOAuthService.MAX_IN_MEMORY_NONCES) {
      this.pruneExpiredNonces();
      while (this.consumedNonces.size > MetaOAuthService.MAX_IN_MEMORY_NONCES) {
        const oldestKey = this.consumedNonces.keys().next().value;
        if (!oldestKey) break;
        this.consumedNonces.delete(oldestKey);
      }
    }

    return {
      userId: payload.userId,
      nonce: payload.nonce,
      expiresAt: payload.expiresAt,
    };
  }

  /**
   * 1. Authorization URL for Meta's Unified Login (Facebook Login for Business)
   * Endpoint: https://www.facebook.com/{version}/dialog/oauth
   */
  public getAuthorizationUrl(userId: string): { url: string; state: string } {
    const appId = this.getAppId();
    const configId = this.getLoginConfigId();
    const redirectUri = this.getRedirectUri();
    const version = this.getApiVersion();
    const state = this.generateOAuthState(userId);

    const params = new URLSearchParams({
      client_id: appId,
      config_id: configId,
      redirect_uri: redirectUri,
      response_type: "code",
      state,
    });

    return {
      url: `https://www.facebook.com/${version}/dialog/oauth?${params.toString()}`,
      state,
    };
  }

  /**
   * 2. Server-to-server exchange of authorization code for Business Integration System User Access Token (SUAT).
   * Endpoint: GET https://graph.facebook.com/{version}/oauth/access_token
   */
  public async exchangeCodeForToken(
    code: string,
    overrideRedirectUri?: string
  ): Promise<MetaTokenResponse> {
    const appId = this.getAppId();
    const appSecret = this.getAppSecret();
    const redirectUri = overrideRedirectUri || this.getRedirectUri();
    const version = this.getApiVersion();

    // Strip trailing '#_' fragment if appended by Meta OAuth redirect
    const cleanCode = code.trim().replace(/#_$/, "");

    const params = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code: cleanCode,
    });

    const url = `https://graph.facebook.com/${version}/oauth/access_token`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = (await res.json()) as any;

    if (!res.ok || data.error) {
      const message =
        data.error?.message || `Meta OAuth token exchange failed with HTTP ${res.status}`;
      throw new Error(`Meta token exchange failed: ${message}`);
    }

    if (!data.access_token) {
      throw new Error("Meta OAuth response missing access_token");
    }

    return {
      accessToken: data.access_token,
      tokenType: data.token_type,
      expiresIn: typeof data.expires_in === "number" ? data.expires_in : undefined,
    };
  }

  /**
   * 3. Discovers Instagram Professional accounts authorized under Unified Login without requiring a Facebook Page.
   * Endpoint: GET https://graph.facebook.com/{version}/me/assigned_instagram_accounts
   */
  public async getAssignedInstagramAccounts(
    accessToken: string
  ): Promise<MetaInstagramAccount[]> {
    const version = this.getApiVersion();
    const trimmedToken = accessToken.trim();

    const queryAccounts = async (fields: string): Promise<{ res: Response; json: any }> => {
      const url = `https://graph.facebook.com/${version}/me/assigned_instagram_accounts?fields=${encodeURIComponent(
        fields
      )}`;
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${trimmedToken}`,
        },
      });
      const json = (await res.json()) as any;
      return { res, json };
    };

    let { res, json } = await queryAccounts("id,username,profile_picture_url");

    // Fallback to minimal fields if profile_picture_url is not supported on IGUser edge for a given account/version
    if (
      (!res.ok || json.error) &&
      json.error?.code === 100 &&
      String(json.error?.message || "").includes("profile_picture_url")
    ) {
      ({ res, json } = await queryAccounts("id,username"));
    }

    if (!res.ok || json.error) {
      const errorMessage =
        json.error?.message ||
        `Failed to query assigned Instagram accounts with HTTP ${res.status}`;
      throw new Error(`Instagram account discovery failed: ${errorMessage}`);
    }

    const accounts: MetaInstagramAccount[] = [];
    if (Array.isArray(json.data)) {
      for (const item of json.data) {
        if (item.id && item.username) {
          accounts.push({
            id: String(item.id),
            username: String(item.username),
            name: item.name ? String(item.name) : undefined,
            profilePictureUrl: item.profile_picture_url
              ? String(item.profile_picture_url)
              : undefined,
          });
        }
      }
    }

    return accounts;
  }

  /**
   * 4. Account-level webhook subscription under Unified Login
   * Endpoint: POST https://graph.facebook.com/{version}/{ig_user_id}/subscribed_apps
   */
  public async subscribeAccountToWebhooks(
    igUserId: string,
    accessToken: string,
    subscribedFields: string = process.env.INSTAGRAM_SUBSCRIBED_FIELDS || "comments"
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    const version = this.getApiVersion();
    const url = `https://graph.facebook.com/${version}/${igUserId}/subscribed_apps`;

    const bodyParams = new URLSearchParams({
      subscribed_fields: subscribedFields,
      access_token: accessToken.trim(),
    });

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: bodyParams.toString(),
      });

      const data = (await res.json()) as any;

      if (!res.ok || data.error || data.success === false) {
        const errorMessage =
          data.error?.message ||
          data.error?.error_user_msg ||
          `Meta subscribed_apps request failed with HTTP ${res.status}`;
        console.error(
          `[Meta Subscribed Apps] Failed to subscribe account ${igUserId}:`,
          errorMessage
        );
        return { success: false, data, error: errorMessage };
      }

      return { success: true, data };
    } catch (err: any) {
      console.error(
        `[Meta Subscribed Apps] Network or unexpected error for account ${igUserId}:`,
        err.message
      );
      return { success: false, data: { error: err.message }, error: err.message };
    }
  }

  private formatGenericCardText(messageText: string): {
    title: string;
    subtitle?: string;
  } {
    const collapsed = messageText.replace(/\s+/g, " ").trim();
    if (collapsed.length <= 80) {
      return { title: collapsed };
    }

    let cut = collapsed.lastIndexOf(" ", 77);
    if (cut < 40) cut = 77;
    const title = `${collapsed.slice(0, cut).trim()}...`;
    const remainder = collapsed.slice(cut).trim();
    const subtitle =
      remainder.length > 80 ? `${remainder.slice(0, 77).trim()}...` : remainder;

    return subtitle ? { title, subtitle } : { title };
  }

  private async dispatchPrivateReplyRequest(
    url: string,
    accessToken: string,
    payload: unknown
  ): Promise<{ recipientId?: string; messageId?: string }> {
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    } catch (networkErr: any) {
      // Network timeout / connection drop: delivery status is UNCERTAIN
      throw new PrivateReplyError(
        `Network error dispatching private reply: ${networkErr.message}`,
        { isUncertainDelivery: true }
      );
    }

    if (res.status >= 500) {
      // 5xx Server Error from Meta: delivery status is UNCERTAIN
      throw new PrivateReplyError(
        `Meta API server error with HTTP ${res.status}`,
        { isUncertainDelivery: true, status: res.status }
      );
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      throw new PrivateReplyError(
        `Invalid response from Meta API with HTTP ${res.status}`,
        { isUncertainDelivery: true, status: res.status }
      );
    }

    // Check for HTTP 429 or Meta rate limit error codes (4, 17, 32, 613)
    const isRateLimit =
      res.status === 429 ||
      data?.error?.code === 4 ||
      data?.error?.code === 17 ||
      data?.error?.code === 32 ||
      data?.error?.code === 613;

    if (isRateLimit) {
      const errorMessage =
        data?.error?.message || `Rate limit reached (HTTP ${res.status})`;
      throw new PrivateReplyError(`Meta API rate limit reached: ${errorMessage}`, {
        isRateLimit: true,
        isDefiniteFailure: false,
        isUncertainDelivery: false,
        status: res.status,
        code: data?.error?.code ?? 429,
      });
    }

    if (!res.ok || data.error) {
      // 4xx Client Error: Meta definitively rejected the request without sending message
      const errorMessage =
        data.error?.message ||
        `Private reply request failed with HTTP ${res.status}`;
      throw new PrivateReplyError(`Private reply failed: ${errorMessage}`, {
        isDefiniteFailure: true,
        status: res.status,
        code: data.error?.code,
      });
    }

    if (!data.message_id) {
      throw new PrivateReplyError("Meta API response missing message_id", {
        isUncertainDelivery: true,
        status: res.status,
      });
    }

    return {
      recipientId: data.recipient_id,
      messageId: data.message_id,
    };
  }

  /**
   * 5. Private reply helper (direct message to a commenter via graph.facebook.com)
   * Endpoint: POST https://graph.facebook.com/{version}/{ig_user_id}/messages
   *
   * Meta Rules & Policies:
   * - Strictly 1 private reply per comment ID.
   * - Standard comments (Posts, Reels, Ads): Must be sent within 7 days of comment creation.
   * - Live comments: Disabled for now per product requirements.
   * - recipient object must specify comment_id.
   * - When ctaButton is configured, sends a Generic Template card and falls back to plain text on 4xx rejection.
   */
  public async sendPrivateReply(
    igUserId: string,
    accessToken: string,
    params: {
      commentId: string;
      messageText: string;
      ctaButton?: {
        label: string;
        url: string;
      };
      commentCreatedAt?: Date | number;
    }
  ): Promise<{ recipientId?: string; messageId?: string }> {
    if (!params.commentId || !params.messageText) {
      throw new PrivateReplyError(
        "Missing required commentId or messageText for private reply",
        { isDefiniteFailure: true }
      );
    }

    const now = Date.now();
    const commentTime = params.commentCreatedAt
      ? params.commentCreatedAt instanceof Date
        ? params.commentCreatedAt.getTime()
        : typeof params.commentCreatedAt === "number"
        ? params.commentCreatedAt
        : new Date(params.commentCreatedAt).getTime()
      : undefined;

    // Enforce 7-day time window for standard comments
    if (commentTime) {
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      if (now - commentTime > sevenDaysMs) {
        throw new PrivateReplyError(
          "Private reply cannot be sent: comment is older than 7 days",
          { isDefiniteFailure: true }
        );
      }
    }

    const version = this.getApiVersion();
    const url = `https://graph.facebook.com/${version}/${igUserId}/messages`;

    if (params.ctaButton?.label && params.ctaButton?.url) {
      const { title, subtitle } = this.formatGenericCardText(params.messageText);
      const buttonTitle = params.ctaButton.label.trim().slice(0, 20);
      const ctaUrl = params.ctaButton.url.trim();

      const templatePayload = {
        recipient: {
          comment_id: params.commentId,
        },
        message: {
          attachment: {
            type: "template",
            payload: {
              template_type: "generic",
              elements: [
                {
                  title,
                  ...(subtitle ? { subtitle } : {}),
                  default_action: {
                    type: "web_url",
                    url: ctaUrl,
                  },
                  buttons: [
                    {
                      type: "web_url",
                      url: ctaUrl,
                      title: buttonTitle,
                    },
                  ],
                },
              ],
            },
          },
        },
      };

      try {
        return await this.dispatchPrivateReplyRequest(url, accessToken, templatePayload);
      } catch (err) {
        if (err instanceof PrivateReplyError && err.isDefiniteFailure) {
          console.warn(
            `[Meta Private Reply] Generic template card rejected (${err.message}); retrying as plain text fallback.`
          );
          const fallbackPayload = {
            recipient: {
              comment_id: params.commentId,
            },
            message: {
              text: `${params.messageText}\n\n${buttonTitle}: ${ctaUrl}`,
            },
          };
          return this.dispatchPrivateReplyRequest(url, accessToken, fallbackPayload);
        }
        throw err;
      }
    }

    const payload = {
      recipient: {
        comment_id: params.commentId,
      },
      message: {
        text: params.messageText,
      },
    };

    return this.dispatchPrivateReplyRequest(url, accessToken, payload);
  }

  /**
   * 6. Lists recent Instagram media (Posts, Carousels, Reels) for an authorized Instagram account.
   * Endpoint: GET https://graph.facebook.com/{version}/{ig_user_id}/media
   */
  public async getInstagramMedia(
    igUserId: string,
    accessToken: string,
    options?: { limit?: number; after?: string }
  ): Promise<MetaInstagramMediaResponse> {
    const version = this.getApiVersion();
    const trimmedToken = accessToken.trim();
    const limit = Math.min(Math.max(options?.limit ?? 18, 1), 50);

    const queryMedia = async (fields: string): Promise<{ res: Response; json: any }> => {
      const params = new URLSearchParams({
        fields,
        limit: String(limit),
      });
      if (options?.after) {
        params.set("after", options.after);
      }

      const url = `https://graph.facebook.com/${version}/${encodeURIComponent(
        igUserId
      )}/media?${params.toString()}`;

      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${trimmedToken}`,
        },
      });
      const json = (await res.json()) as any;
      return { res, json };
    };

    let { res, json } = await queryMedia(
      "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp"
    );

    if ((!res.ok || json.error) && json.error?.code === 100) {
      ({ res, json } = await queryMedia(
        "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp"
      ));
    }

    if (!res.ok || json.error) {
      const errorMessage =
        json.error?.message || `Failed to fetch Instagram media with HTTP ${res.status}`;
      const err = new Error(`Instagram media fetch failed: ${errorMessage}`);
      (err as any).statusCode = res.status >= 400 && res.status < 500 ? 502 : 502;
      throw err;
    }

    const items: MetaInstagramMediaItem[] = Array.isArray(json.data)
      ? json.data
          .filter((item: any) => item && item.id)
          .map((item: any) => {
            const mediaType = item.media_type ? String(item.media_type) : "IMAGE";
            const mediaUrl = item.media_url ? String(item.media_url) : null;
            const thumbnailUrl = item.thumbnail_url
              ? String(item.thumbnail_url)
              : mediaType !== "VIDEO"
                ? mediaUrl
                : null;

            return {
              id: String(item.id),
              caption: item.caption ? String(item.caption) : null,
              mediaType,
              mediaProductType: item.media_product_type
                ? String(item.media_product_type)
                : null,
              thumbnailUrl,
              mediaUrl,
              permalink: item.permalink ? String(item.permalink) : null,
              timestamp: item.timestamp ? String(item.timestamp) : null,
            };
          })
      : [];

    const nextCursor =
      json.paging?.next && json.paging?.cursors?.after
        ? String(json.paging.cursors.after)
        : null;

    return { items, nextCursor };
  }

  /**
   * 6. Public comment auto-reply helper via graph.facebook.com
   * Endpoint: POST https://graph.facebook.com/{version}/{comment_id}/replies
   */
  public async sendPublicCommentReply(
    commentId: string,
    accessToken: string,
    messageText: string
  ): Promise<{ id?: string }> {
    const trimmedText = messageText.trim();
    if (!commentId || !trimmedText) {
      throw new Error("commentId and non-empty messageText are required for public comment reply");
    }

    const version = this.getApiVersion();
    const url = `https://graph.facebook.com/${version}/${encodeURIComponent(commentId)}/replies`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: trimmedText }),
    });

    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || data?.error) {
      const errMsg =
        data?.error?.message || `Public comment reply failed with HTTP ${res.status}`;
      throw new Error(errMsg);
    }

    return { id: data?.id ? String(data.id) : undefined };
  }
}

export const metaOAuthService = new MetaOAuthService();
