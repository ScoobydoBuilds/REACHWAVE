process.env.NODE_ENV = "test";
process.env.META_APP_ID = "1168021242449329";
process.env.META_APP_SECRET = "mock_meta_app_secret_456789abcdef";
process.env.META_LOGIN_CONFIG_ID = "1463733431752599";
process.env.META_REDIRECT_URI = "https://roamer-doily-blast.ngrok-free.dev/api/instagram/callback";
process.env.META_GRAPH_API_VERSION = "v27.0";
process.env.TOKEN_ENCRYPTION_KEY = "test_encryption_key_32bytes_hex_looply!";

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { prisma } from "./lib/prisma.js";
import { encryptToken, decryptToken } from "./lib/crypto.js";
import { metaOAuthService } from "./services/meta-oauth.service.js";

describe("Instagram Account Connection (Meta Unified Login)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();

  // User A (Legitimate Owner)
  const userAClerkId = `clerk_ig_user_a_${testSuffix}`;
  let userAId: string;

  // User B (Unauthorized Tenant)
  const userBClerkId = `clerk_ig_user_b_${testSuffix}`;
  let userBId: string;

  before(async () => {
    // 1. Seed User A
    const userA = await prisma.user.create({
      data: {
        clerkId: userAClerkId,
        email: `ig_user_a_${testSuffix}@looply.internal`,
        firstName: "Instagram",
        lastName: "Alpha",
      },
    });
    userAId = userA.id;

    // 2. Seed User B
    const userB = await prisma.user.create({
      data: {
        clerkId: userBClerkId,
        email: `ig_user_b_${testSuffix}@looply.internal`,
        firstName: "Instagram",
        lastName: "Beta",
      },
    });
    userBId = userB.id;

    // 3. Dynamically import server to respect test environment
    const serverModule = await import("./server.js");
    app = serverModule.default;

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://localhost:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    try {
      await prisma.user.deleteMany({
        where: { id: { in: [userAId, userBId] } },
      });
    } catch {
      // Ignore cleanup error
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  describe("1. Token Encryption & Cryptographic Security", () => {
    it("should encrypt plaintext token using AES-256-GCM and format as iv:authTag:ciphertext", () => {
      const rawToken = "EAAG_mock_system_user_access_token_123456";
      const encrypted = encryptToken(rawToken);

      assert.notEqual(encrypted, rawToken);
      const parts = encrypted.split(":");
      assert.equal(parts.length, 3);
      assert.equal(parts[0].length, 24); // 12-byte IV in hex = 24 chars
      assert.equal(parts[1].length, 32); // 16-byte Auth Tag in hex = 32 chars
    });

    it("should decrypt encrypted token back to the exact original plaintext", () => {
      const rawToken = "EAAG_mock_system_user_access_token_super_secret_value";
      const encrypted = encryptToken(rawToken);
      const decrypted = decryptToken(encrypted);

      assert.equal(decrypted, rawToken);
    });

    it("should throw an error if encrypted ciphertext or auth tag is tampered with", () => {
      const rawToken = "EAAG_mock_token_integrity_verification";
      const encrypted = encryptToken(rawToken);
      const parts = encrypted.split(":");

      // Tamper with the ciphertext
      const tamperedParts = [
        parts[0],
        parts[1],
        parts[2].slice(0, -4) + "dead",
      ];
      const tamperedPayload = tamperedParts.join(":");

      assert.throws(() => decryptToken(tamperedPayload), /unsupported state or unable to authenticate data/i);
    });
  });

  describe("2. Meta Unified Login OAuth & CSRF Protection", () => {
    before(() => {
      metaOAuthService.clearConsumedNoncesForTesting();
    });

    it("should generate a verifiable signed state string containing user ID", () => {
      const state = metaOAuthService.generateOAuthState(userAId);
      assert.ok(state);
      assert.ok(state.includes("."));

      const verified = metaOAuthService.verifyOAuthState(state);
      assert.equal(verified.userId, userAId);
    });

    it("should reject tampered state string with signature verification error", () => {
      const state = metaOAuthService.generateOAuthState(userAId);
      const [payload] = state.split(".");
      const forgedState = `${payload}.0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef`;

      assert.throws(
        () => metaOAuthService.verifyOAuthState(forgedState),
        /signature verification failed/i
      );
    });

    it("should reject expired state string", () => {
      // Generate state with negative TTL (-100ms)
      const expiredState = metaOAuthService.generateOAuthState(userAId, -100);

      assert.throws(
        () => metaOAuthService.verifyOAuthState(expiredState),
        /state has expired/i
      );
    });

    it("should reject replaying an already consumed OAuth state string (single-use nonce)", () => {
      const state = metaOAuthService.generateOAuthState(userAId);

      // First verification MUST succeed
      const verified = metaOAuthService.verifyOAuthState(state);
      assert.equal(verified.userId, userAId);

      // Replaying the exact same state MUST be rejected
      assert.throws(
        () => metaOAuthService.verifyOAuthState(state),
        /replay detected/i
      );
    });

    it("should build Unified Login URL pointing to facebook.com/v27.0/dialog/oauth with config_id and redirect_uri", () => {
      const { url, state } = metaOAuthService.getAuthorizationUrl(userAId);

      assert.ok(url.startsWith("https://www.facebook.com/v27.0/dialog/oauth"));
      const parsed = new URL(url);
      assert.equal(parsed.searchParams.get("client_id"), "1168021242449329");
      assert.equal(parsed.searchParams.get("config_id"), "1463733431752599");
      assert.equal(
        parsed.searchParams.get("redirect_uri"),
        "https://roamer-doily-blast.ngrok-free.dev/api/instagram/callback"
      );
      assert.equal(parsed.searchParams.get("response_type"), "code");
      assert.equal(parsed.searchParams.get("state"), state);

      // Must NOT use deprecated Instagram Login endpoint or raw scopes
      assert.equal(url.includes("instagram.com/oauth/authorize"), false);
      assert.equal(parsed.searchParams.has("scope"), false);
    });
  });

  describe("3. Authorization Initiation Endpoints", () => {
    it("GET /api/instagram/connect — should return 401 when unauthenticated", async () => {
      const res = await fetch(`${baseUrl}/api/instagram/connect`);
      assert.equal(res.status, 401);
    });

    it("GET /api/instagram/connect — should return Meta Unified Login authorization URL and configId", async () => {
      const res = await fetch(`${baseUrl}/api/instagram/connect`, {
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.ok(body.authUrl);
      assert.ok(body.state);
      assert.ok(body.authUrl.startsWith("https://www.facebook.com/v27.0/dialog/oauth"));
      assert.equal(body.configId, "1463733431752599");
      assert.equal(
        body.redirectUri,
        "https://roamer-doily-blast.ngrok-free.dev/api/instagram/callback"
      );
    });
  });

  describe("4. OAuth Callback & Account Persistence (Meta Unified Login)", () => {
    let originalFetch: typeof globalThis.fetch;

    before(() => {
      originalFetch = globalThis.fetch;
    });

    after(() => {
      globalThis.fetch = originalFetch;
    });

    it("GET /api/instagram/callback — should reject missing code or state with 400", async () => {
      const res = await fetch(`${baseUrl}/api/instagram/callback`);
      assert.equal(res.status, 400);

      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.error, /missing/i);
    });

    it("GET /api/instagram/callback — should reject tampered state with 400 (CSRF protection)", async () => {
      const res = await fetch(
        `${baseUrl}/api/instagram/callback?code=mock_code_123&state=fake.tampered`
      );
      assert.equal(res.status, 400);

      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.details, /signature verification failed/i);
    });

    it("GET /api/instagram/callback — should handle Meta error responses gracefully", async () => {
      const res = await fetch(
        `${baseUrl}/api/instagram/callback?error=access_denied&error_description=Permissions+not+granted`
      );
      assert.equal(res.status, 400);

      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.details, /permissions not granted/i);
    });

    it("GET /api/instagram/callback — should exchange code for SUAT, discover assigned IG account without Facebook Page, subscribe webhooks, and persist encrypted token", async () => {
      const mockSuat = "EAAG_mock_system_user_access_token_789012";
      const mockIgId = `ig_professional_${testSuffix}`;
      const mockIgUsername = `brand_growth_${testSuffix}`;
      const subscribedAppsCalls: Array<{ url: string; method?: string; body?: string }> = [];
      let tokenExchangeUrl = "";
      let tokenExchangeMethod = "";
      let tokenExchangeBody = "";
      let queriedFacebookPages = false;

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;

        // 1. Mock graph.facebook.com/{version}/oauth/access_token
        if (urlStr.includes("graph.facebook.com/v27.0/oauth/access_token")) {
          tokenExchangeUrl = urlStr;
          tokenExchangeMethod = String(init?.method || "GET").toUpperCase();
          tokenExchangeBody = String(init?.body || "");
          return new Response(
            JSON.stringify({
              access_token: mockSuat,
              token_type: "bearer",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        // 2. Mock graph.facebook.com/{version}/me/assigned_instagram_accounts
        if (urlStr.includes("graph.facebook.com/v27.0/me/assigned_instagram_accounts")) {
          assert.equal(init?.headers?.["Authorization"], `Bearer ${mockSuat}`);
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: mockIgId,
                  username: mockIgUsername,
                  profile_picture_url: "https://cdn.instagram.com/avatar.jpg",
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        // Ensure Facebook Page endpoint is never called (Instagram-only)
        if (urlStr.includes("/me/accounts")) {
          queriedFacebookPages = true;
          return new Response(JSON.stringify({ data: [] }), { status: 200 });
        }

        // 3. Mock graph.facebook.com/{version}/{ig_user_id}/subscribed_apps
        if (urlStr.includes("graph.facebook.com/v27.0/") && urlStr.includes("/subscribed_apps")) {
          subscribedAppsCalls.push({
            url: urlStr,
            method: init?.method,
            body: init?.body,
          });
          return new Response(
            JSON.stringify({ success: true }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return originalFetch(input, init);
      };

      const validState = metaOAuthService.generateOAuthState(userAId);
      const res = await fetch(
        `${baseUrl}/api/instagram/callback?code=mock_valid_auth_code%23_&state=${encodeURIComponent(validState)}`
      );

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.data.length, 1);
      assert.equal(body.data[0].instagramId, mockIgId);
      assert.equal(body.data[0].username, mockIgUsername);
      assert.equal(body.data[0].webhookSubscribed, true);
      assert.equal(body.data[0].tokenExpiresAt, null);
      assert.equal(queriedFacebookPages, false);

      // Verify token exchange uses POST form body (never exposes client_secret in URL query string)
      const parsedTokenUrl = new URL(tokenExchangeUrl);
      assert.equal(tokenExchangeMethod, "POST");
      assert.equal(parsedTokenUrl.search, "");
      const tokenBodyParams = new URLSearchParams(tokenExchangeBody);
      assert.equal(tokenBodyParams.get("client_id"), "1168021242449329");
      assert.equal(tokenBodyParams.get("code"), "mock_valid_auth_code");
      assert.equal(
        tokenBodyParams.get("redirect_uri"),
        "https://roamer-doily-blast.ngrok-free.dev/api/instagram/callback"
      );

      // Verify DB persistence and token encryption
      const dbAccount = await prisma.instagramAccount.findUnique({
        where: { instagramId: mockIgId },
      });

      assert.ok(dbAccount);
      assert.equal(dbAccount.userId, userAId);
      assert.equal(dbAccount.instagramId, mockIgId);
      assert.equal(dbAccount.username, mockIgUsername);
      assert.equal(dbAccount.webhookSubscribed, true);
      assert.equal(dbAccount.tokenExpiresAt, null);
      assert.ok(dbAccount.accessTokenEncrypted);
      assert.notEqual(dbAccount.accessTokenEncrypted, mockSuat);

      // Verify token can be decrypted back to SUAT
      const decrypted = decryptToken(dbAccount.accessTokenEncrypted!);
      assert.equal(decrypted, mockSuat);

      // Verify account-level webhook subscription hit graph.facebook.com
      assert.equal(subscribedAppsCalls.length, 1);
      assert.ok(subscribedAppsCalls[0].url.startsWith("https://graph.facebook.com/v27.0/"));
      assert.ok(subscribedAppsCalls[0].url.includes(`/${mockIgId}/subscribed_apps`));
      assert.equal(subscribedAppsCalls[0].method, "POST");
      assert.ok(subscribedAppsCalls[0].body?.includes("subscribed_fields=comments"));
    });

    it("GET /api/instagram/callback — should return 400 when no Instagram accounts are assigned", async () => {
      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;

        if (urlStr.includes("graph.facebook.com/v27.0/oauth/access_token")) {
          return new Response(
            JSON.stringify({ access_token: "EAAG_empty_accounts_token", token_type: "bearer" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        if (urlStr.includes("graph.facebook.com/v27.0/me/assigned_instagram_accounts")) {
          return new Response(
            JSON.stringify({ data: [] }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return originalFetch(input, init);
      };

      const validState = metaOAuthService.generateOAuthState(userAId);
      const res = await fetch(
        `${baseUrl}/api/instagram/callback?code=mock_empty_code&state=${encodeURIComponent(validState)}`
      );

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.details, /no instagram professional accounts/i);
    });
  });

  describe("5. Token Verification / Refresh Endpoint", () => {
    let originalFetch: typeof globalThis.fetch;

    before(() => {
      originalFetch = globalThis.fetch;
    });

    after(() => {
      globalThis.fetch = originalFetch;
    });

    it("POST /api/instagram/accounts/:id/refresh — should verify Unified Login token via graph.facebook.com without redundant webhook re-subscription", async () => {
      const refreshSubscribedAppsCalls: string[] = [];

      const account = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(account);

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;

        if (urlStr.includes("graph.facebook.com/v27.0/me/assigned_instagram_accounts")) {
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: account.instagramId,
                  username: account.username,
                  profile_picture_url: "https://cdn.instagram.com/avatar_updated.jpg",
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        if (urlStr.includes("/subscribed_apps")) {
          refreshSubscribedAppsCalls.push(urlStr);
          return new Response(
            JSON.stringify({ success: true }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return originalFetch(input, init);
      };

      const res = await fetch(`${baseUrl}/api/instagram/accounts/${account.id}/refresh`, {
        method: "POST",
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.data.isActive, true);
      assert.equal(body.data.instagramId, account.instagramId);

      // Verify no redundant re-subscription call was made during verification
      assert.equal(refreshSubscribedAppsCalls.length, 0);
    });
  });

  describe("6. Account Management & Tenant Isolation", () => {
    it("GET /api/instagram/accounts — should list User A's connected accounts and redact token", async () => {
      const res = await fetch(`${baseUrl}/api/instagram/accounts`, {
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.count, 1);
      assert.ok(body.data[0].id);
      assert.ok(body.data[0].instagramId);
      assert.ok(body.data[0].username);
      assert.equal("tokenExpiresAt" in body.data[0], true);

      // STRICT CHECK: Token must never be exposed
      assert.equal("accessToken" in body.data[0], false);
      assert.equal("accessTokenEncrypted" in body.data[0], false);
    });

    it("GET /api/instagram/accounts — should return empty list for User B (Tenant Isolation)", async () => {
      const res = await fetch(`${baseUrl}/api/instagram/accounts`, {
        headers: {
          "x-test-clerk-id": userBClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.count, 0);
      assert.deepEqual(body.data, []);
    });

    it("POST /api/instagram/accounts/:id/refresh — should prevent User B from refreshing User A's account (400/404)", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}/refresh`,
        {
          method: "POST",
          headers: {
            "x-test-clerk-id": userBClerkId,
          },
        }
      );

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.details, /not found/i);
    });

    it("POST /api/instagram/accounts/:id/reconnect — should prevent User B from reconnecting User A's account (404)", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}/reconnect`,
        {
          method: "POST",
          headers: {
            "x-test-clerk-id": userBClerkId,
          },
        }
      );

      assert.equal(res.status, 404);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
    });

    it("DELETE /api/instagram/accounts/:id — should prevent User B from deleting User A's account (404)", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}`,
        {
          method: "DELETE",
          headers: {
            "x-test-clerk-id": userBClerkId,
          },
        }
      );

      assert.equal(res.status, 404);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
    });

    it("POST /api/instagram/accounts/:id/reconnect — should allow User A to generate Unified Login reconnection URL", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}/reconnect`,
        {
          method: "POST",
          headers: {
            "x-test-clerk-id": userAClerkId,
          },
        }
      );

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.ok(body.authUrl);
      assert.ok(body.authUrl.startsWith("https://www.facebook.com/v27.0/dialog/oauth"));
      assert.ok(body.authUrl.includes("config_id=1463733431752599"));
    });

    it("POST /api/instagram/accounts/:id/subscribe-webhooks — should allow User A to retry webhook subscription via graph.facebook.com", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const originalFetch = globalThis.fetch;
      let retrySubscribedUrl = "";
      try {
        globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
          const urlStr = typeof input === "string" ? input : input.url;
          if (urlStr.includes("/subscribed_apps")) {
            retrySubscribedUrl = urlStr;
            return new Response(
              JSON.stringify({ success: true }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return originalFetch(input, init);
        };

        const res = await fetch(
          `${baseUrl}/api/instagram/accounts/${userAAccount.id}/subscribe-webhooks`,
          {
            method: "POST",
            headers: {
              "x-test-clerk-id": userAClerkId,
            },
          }
        );

        assert.equal(res.status, 200);
        const body = (await res.json()) as any;
        assert.equal(body.success, true);
        assert.equal(body.data.webhookSubscribed, true);
        assert.ok(retrySubscribedUrl.startsWith("https://graph.facebook.com/v27.0/"));
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("POST /api/instagram/accounts/:id/subscribe-webhooks — should prevent User B from retrying User A's subscription (400/404)", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}/subscribe-webhooks`,
        {
          method: "POST",
          headers: {
            "x-test-clerk-id": userBClerkId,
          },
        }
      );

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
    });

    it("DELETE /api/instagram/accounts/:id — should allow User A to disconnect their account", async () => {
      const userAAccount = await prisma.instagramAccount.findFirst({
        where: { userId: userAId },
      });
      assert.ok(userAAccount);

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${userAAccount.id}`,
        {
          method: "DELETE",
          headers: {
            "x-test-clerk-id": userAClerkId,
          },
        }
      );

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);

      // Verify deletion from database
      const deletedAccount = await prisma.instagramAccount.findUnique({
        where: { id: userAAccount.id },
      });
      assert.equal(deletedAccount, null);
    });
  });

  describe("7. Meta Private Replies Helper (POST https://graph.facebook.com/v27.0/{ig_user_id}/messages)", () => {
    let originalFetch: typeof globalThis.fetch;

    before(() => {
      originalFetch = globalThis.fetch;
    });

    after(() => {
      globalThis.fetch = originalFetch;
    });

    it("should successfully send private reply via graph.facebook.com with comment_id recipient and return recipient_id and message_id", async () => {
      const mockIgId = "ig_prof_account_12345";
      const mockCommentId = "comment_meta_999";
      let capturedUrl = "";
      let capturedHeaders: any;
      let capturedBody: any;

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.includes("/messages")) {
          capturedUrl = urlStr;
          capturedHeaders = init?.headers;
          capturedBody = JSON.parse(init?.body as string);
          return new Response(
            JSON.stringify({
              recipient_id: "customer_ig_user_1",
              message_id: "m_mid.1234567890",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      const result = await metaOAuthService.sendPrivateReply(
        mockIgId,
        "mock_valid_suat_token",
        {
          commentId: mockCommentId,
          messageText: "Thanks for commenting! Here is the link: https://looply.io",
          commentCreatedAt: Date.now() - 3600000, // 1 hour ago
        }
      );

      assert.equal(result.recipientId, "customer_ig_user_1");
      assert.equal(result.messageId, "m_mid.1234567890");
      assert.equal(
        capturedUrl,
        `https://graph.facebook.com/v27.0/${mockIgId}/messages`
      );
      assert.equal(capturedHeaders?.["Authorization"], "Bearer mock_valid_suat_token");
      assert.deepEqual(capturedBody, {
        recipient: { comment_id: mockCommentId },
        message: { text: "Thanks for commenting! Here is the link: https://looply.io" },
      });
    });

    it("should reject sending private reply when comment is older than 7 days per Meta policy", async () => {
      const mockIgId = "ig_prof_account_12345";
      const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;

      await assert.rejects(
        () =>
          metaOAuthService.sendPrivateReply(mockIgId, "mock_token", {
            commentId: "comment_old_123",
            messageText: "Sorry for late reply",
            commentCreatedAt: eightDaysAgo,
          }),
        /older than 7 days/i
      );
    });

    it("should classify Meta 4xx client errors as definite failure (isDefiniteFailure: true)", async () => {
      const mockIgId = "ig_prof_account_12345";

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.includes("/messages")) {
          return new Response(
            JSON.stringify({
              error: {
                message: "Invalid parameter: comment_id not found",
                type: "OAuthException",
                code: 100,
              },
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        await metaOAuthService.sendPrivateReply(mockIgId, "mock_token", {
          commentId: "comment_def_fail",
          messageText: "Test reply",
        });
        assert.fail("Expected sendPrivateReply to throw");
      } catch (err: any) {
        assert.equal(err.isDefiniteFailure, true);
        assert.equal(err.isUncertainDelivery, false);
        assert.equal(err.status, 400);
        assert.equal(err.code, 100);
      }
    });

    it("should classify network timeouts and connection drops as uncertain delivery (isUncertainDelivery: true)", async () => {
      const mockIgId = "ig_prof_account_12345";

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.includes("/messages")) {
          throw new Error("fetch failed: connection timed out");
        }
        return originalFetch(input, init);
      };

      try {
        await metaOAuthService.sendPrivateReply(mockIgId, "mock_token", {
          commentId: "comment_uncertain_net",
          messageText: "Test reply",
        });
        assert.fail("Expected sendPrivateReply to throw");
      } catch (err: any) {
        assert.equal(err.isUncertainDelivery, true);
        assert.equal(err.isDefiniteFailure, false);
      }
    });

    it("should classify Meta 5xx server errors as uncertain delivery (isUncertainDelivery: true)", async () => {
      const mockIgId = "ig_prof_account_12345";

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.includes("/messages")) {
          return new Response(
            JSON.stringify({
              error: { message: "Internal server error", code: 2 },
            }),
            { status: 503, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        await metaOAuthService.sendPrivateReply(mockIgId, "mock_token", {
          commentId: "comment_uncertain_503",
          messageText: "Test reply",
        });
        assert.fail("Expected sendPrivateReply to throw");
      } catch (err: any) {
        assert.equal(err.isUncertainDelivery, true);
        assert.equal(err.isDefiniteFailure, false);
        assert.equal(err.status, 503);
      }
    });

    it("should classify Meta HTTP 429 rate limits as isRateLimit: true (neither ordinary permanent 4xx nor uncertain delivery)", async () => {
      const mockIgId = "ig_prof_account_12345";

      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.includes("/messages")) {
          return new Response(
            JSON.stringify({
              error: {
                message: "Application request limit reached",
                type: "OAuthException",
                code: 4,
              },
            }),
            { status: 429, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        await metaOAuthService.sendPrivateReply(mockIgId, "mock_token", {
          commentId: "comment_rate_limited",
          messageText: "Test reply",
        });
        assert.fail("Expected sendPrivateReply to throw");
      } catch (err: any) {
        assert.equal(err.isRateLimit, true);
        assert.equal(err.isDefiniteFailure, false);
        assert.equal(err.isUncertainDelivery, false);
        assert.equal(err.status, 429);
        assert.equal(err.code, 4);
      }
    });
  });
});
