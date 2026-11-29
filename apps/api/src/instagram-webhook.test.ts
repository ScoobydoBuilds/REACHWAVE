process.env.NODE_ENV = "test";
process.env.META_APP_SECRET = "mock_webhook_secret_9876543210fedcba";
process.env.META_WEBHOOK_VERIFY_TOKEN = "looply_verify_token_secure_123";

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import type { Server } from "node:http";
import { prisma } from "./lib/prisma.js";
import { encryptToken } from "./lib/crypto.js";

function signPayload(body: string, secret: string): string {
  const hash = crypto.createHmac("sha256", secret).update(body).digest("hex");
  return `sha256=${hash}`;
}

const getNowSeconds = () => Math.floor(Date.now() / 1000);

describe("Instagram Webhook Receiver (/api/webhooks/instagram)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;
  let originalFetch: typeof globalThis.fetch;
  let metaMessagesHandler: ((input: any, init?: any) => Promise<Response>) | undefined;

  const testSuffix = Date.now().toString();

  // Test User & Instagram Account
  const testClerkId = `clerk_wh_user_${testSuffix}`;
  let testUserId: string;
  const testIgScopedId = `ig_scoped_wh_${testSuffix}`;
  let testInstagramAccountId: string;
  let testRuleId: string;

  before(async () => {
    originalFetch = globalThis.fetch;
    globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
      const urlStr = typeof input === "string" ? input : input.url;
      if (urlStr.includes("/messages")) {
        if (metaMessagesHandler) {
          return metaMessagesHandler(input, init);
        }
        return new Response(
          JSON.stringify({
            recipient_id: "mock_recipient_1",
            message_id: `m_mock_msg_${Date.now()}`,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(input, init);
    };

    // 1. Seed User
    const user = await prisma.user.create({
      data: {
        clerkId: testClerkId,
        email: `webhook_test_${testSuffix}@looply.internal`,
        firstName: "Webhook",
        lastName: "Tester",
      },
    });
    testUserId = user.id;

    // 2. Seed InstagramAccount with encrypted token
    const igAccount = await prisma.instagramAccount.create({
      data: {
        userId: testUserId,
        instagramId: testIgScopedId,
        username: `business_wh_${testSuffix}`,
        isActive: true,
        accessTokenEncrypted: encryptToken("mock_valid_user_access_token_123"),
      },
    });
    testInstagramAccountId = igAccount.id;

    // 3. Seed active AutomationRule
    const rule = await prisma.automationRule.create({
      data: {
        userId: testUserId,
        instagramAccountId: testInstagramAccountId,
        name: "Pricing Webhook Rule",
        targetType: "ALL_POSTS",
        matchType: "CONTAINS_WORD",
        keywords: ["price", "pricing"],
        dmMessageTemplate: "Plans start at $29/mo! Check out https://looply.io",
        isActive: true,
      },
    });
    testRuleId = rule.id;

    // 4. Start ephemeral test server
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
    globalThis.fetch = originalFetch;

    try {
      if (testUserId) {
        await prisma.user.delete({ where: { id: testUserId } });
      }
    } catch {
      // Ignore cleanup error
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  describe("1. GET Webhook Subscription Verification (Handshake)", () => {
    const validVerifyToken = "looply_verify_token_secure_123";

    it("should return raw challenge with HTTP 200 when verify_token matches", async () => {
      const challenge = "1158201444";
      const url = `${baseUrl}/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=${validVerifyToken}&hub.challenge=${challenge}`;

      const res = await fetch(url);
      assert.equal(res.status, 200);

      const text = await res.text();
      assert.equal(text, challenge);
    });

    it("should return HTTP 403 when verify_token is incorrect", async () => {
      const url = `${baseUrl}/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=1158201444`;

      const res = await fetch(url);
      assert.equal(res.status, 403);
      const text = await res.text();
      assert.equal(text, "Forbidden");
    });

    it("should return HTTP 403 when hub.mode is not 'subscribe'", async () => {
      const url = `${baseUrl}/api/webhooks/instagram?hub.mode=unsubscribe&hub.verify_token=${validVerifyToken}&hub.challenge=1158201444`;

      const res = await fetch(url);
      assert.equal(res.status, 403);
    });

    it("should return HTTP 403 when required parameters are missing", async () => {
      const url = `${baseUrl}/api/webhooks/instagram?hub.mode=subscribe`;

      const res = await fetch(url);
      assert.equal(res.status, 403);
    });
  });

  describe("2. POST Webhook Signature Verification (X-Hub-Signature-256)", () => {
    const appSecret = "mock_webhook_secret_9876543210fedcba";

    it("should reject requests missing X-Hub-Signature-256 with 401", async () => {
      const payload = JSON.stringify({ object: "instagram", entry: [] });

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: payload,
      });

      assert.equal(res.status, 401);
      const body = (await res.json()) as any;
      assert.match(body.error, /Missing X-Hub-Signature-256/i);
    });

    it("should reject requests with invalid HMAC signature with 403", async () => {
      const payload = JSON.stringify({ object: "instagram", entry: [] });
      const badSignature = "sha256=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": badSignature,
        },
        body: payload,
      });

      assert.equal(res.status, 403);
      const body = (await res.json()) as any;
      assert.match(body.error, /Invalid X-Hub-Signature-256/i);
    });

    it("should accept valid signed webhook payloads with HTTP 200", async () => {
      const payload = JSON.stringify({ object: "instagram", entry: [] });
      const validSignature = signPayload(payload, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": validSignature,
        },
        body: payload,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
    });
  });

  describe("3. Comment Webhook Processing & Automation Triggering", () => {
    const appSecret = "mock_webhook_secret_9876543210fedcba";
    const commentId = `meta_comment_${testSuffix}`;
    const commenterId = `user_follower_${testSuffix}`;

    it("should process matching comment event, send private reply, and update execution to SUCCESS when message_id returned", async () => {
      const now = getNowSeconds();
      const metaCommentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: commentId,
                  text: "What is the pricing for this?",
                  from: {
                    id: commenterId,
                    username: "curious_customer",
                  },
                  media: {
                    id: `post_media_${testSuffix}`,
                    media_product_type: "FEED",
                  },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(metaCommentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.processed, 1);
      assert.equal(body.results[0].status, "SUCCESS");

      // Verify execution recorded in database as SUCCESS after Meta returned message_id
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId,
          },
        },
      });

      assert.ok(execution);
      assert.equal(execution.commenterId, commenterId);
      assert.equal(execution.status, "SUCCESS");
      assert.ok(execution.messageId);
      assert.match(execution.messageId, /^m_mock_msg_/);

      // Verify CommentReplyLock exists in database
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId },
      });
      assert.ok(lock);
    });

    it("should handle duplicate webhook delivery safely without duplicate executions", async () => {
      const now = getNowSeconds();
      // Re-send the exact same comment payload (simulating Meta network retry)
      const metaCommentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: commentId, // Same commentId!
                  text: "What is the pricing for this?",
                  from: {
                    id: commenterId,
                    username: "curious_customer",
                  },
                  media: {
                    id: `post_media_${testSuffix}`,
                    media_product_type: "FEED",
                  },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(metaCommentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.results[0].status, "SKIPPED");
      assert.equal(body.results[0].skipReason, "DUPLICATE_COMMENT");

      // Verify execution count remains strictly 1 in database
      const count = await prisma.automationExecution.count({
        where: {
          automationRuleId: testRuleId,
          commentId,
        },
      });

      assert.equal(count, 1);
    });

    it("should process comment webhook when field and value are directly on entry (Instagram Login format)", async () => {
      const directCommentId = `meta_direct_comment_${testSuffix}`;
      const directCommenterId = `user_direct_${testSuffix}`;
      const now = getNowSeconds();

      const metaDirectCommentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId, // Matches stored professional account ID
            time: now,
            field: "comments",
            value: {
              id: directCommentId,
              text: "Can I know the pricing details?",
              from: {
                id: directCommenterId,
                username: "direct_buyer",
              },
              media: {
                id: `post_media_${testSuffix}`,
              },
              created_time: now,
            },
          },
        ],
      };

      const rawJson = JSON.stringify(metaDirectCommentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.processed, 1);
      assert.equal(body.results[0].status, "SUCCESS");

      // Verify execution recorded in database as SUCCESS
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: directCommentId,
          },
        },
      });

      assert.ok(execution);
      assert.equal(execution.commenterId, directCommenterId);
      assert.equal(execution.status, "SUCCESS");
    });

    it("should skip self-comments when the account owner comments on their own post (matching Instagram professional account ID)", async () => {
      const selfCommentId = `meta_self_comment_${testSuffix}`;
      const now = getNowSeconds();
      let messagesCalled = false;

      metaMessagesHandler = async () => {
        messagesCalled = true;
        return new Response(
          JSON.stringify({ recipient_id: testIgScopedId, message_id: "m_should_not_send" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const selfCommentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: selfCommentId,
                  text: "Here is the price link for everyone!",
                  from: {
                    id: testIgScopedId, // Matches account.instagramId (not DB UUID)
                    username: `business_wh_${testSuffix}`,
                  },
                  media: {
                    id: `post_media_${testSuffix}`,
                  },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(selfCommentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      metaMessagesHandler = undefined;

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.processed, 1);
      assert.equal(body.results[0].status, "SKIPPED");
      assert.equal(body.results[0].skipReason, "SELF_COMMENT");
      assert.equal(messagesCalled, false);

      const executionCount = await prisma.automationExecution.count({
        where: { commentId: selfCommentId },
      });
      assert.equal(executionCount, 0);
    });

    it("should ignore live_comments webhook events while live comment automation is disabled", async () => {
      const liveCommentId = `meta_live_comment_${testSuffix}`;
      const liveCommenterId = `user_live_${testSuffix}`;
      const now = getNowSeconds();

      const metaLiveCommentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            field: "live_comments",
            value: {
              id: liveCommentId,
              text: "Live stream price question",
              from: {
                id: liveCommenterId,
                username: "live_fan",
              },
              media: {
                id: `post_media_${testSuffix}`,
              },
              created_time: now,
            },
          },
        ],
      };

      const rawJson = JSON.stringify(metaLiveCommentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.processed, 0); // Completely ignored!

      // Verify no execution was recorded in database
      const count = await prisma.automationExecution.count({
        where: { commentId: liveCommentId },
      });
      assert.equal(count, 0);

      // Verify no lock was created
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId: liveCommentId },
      });
      assert.equal(lock, null);
    });

    it("should handle definite failure (Meta 4xx): release CommentReplyLock and allow subsequent retry", async () => {
      const failCommentId = `meta_fail_comment_${testSuffix}`;
      const failCommenterId = `user_fail_${testSuffix}`;
      const now = getNowSeconds();

      // Temporarily mock /messages to return 400 Bad Request (Definite failure)
      metaMessagesHandler = async () =>
        new Response(
          JSON.stringify({
            error: {
              message: "Invalid comment_id",
              type: "OAuthException",
              code: 100,
            },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );

      const commentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: failCommentId,
                  text: "What is the price?",
                  from: { id: failCommenterId, username: "fail_user" },
                  media: { id: `post_media_${testSuffix}` },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(commentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.results[0].status, "FAILED");

      // Verify DB execution marked FAILED
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: failCommentId,
          },
        },
      });
      assert.ok(execution);
      assert.equal(execution.status, "FAILED");

      // Verify CommentReplyLock was DELETED so it can be safely retried
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId: failCommentId },
      });
      assert.equal(lock, null);

      // Now restore /messages mock to succeed and retry the webhook
      metaMessagesHandler = undefined;

      const retryRes = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(retryRes.status, 200);
      const retryBody = (await retryRes.json()) as any;
      assert.equal(retryBody.results[0].status, "SUCCESS");

      const retryExecution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: failCommentId,
          },
        },
      });
      assert.ok(retryExecution);
      assert.equal(retryExecution.status, "SUCCESS");

      // Lock is now acquired
      const retryLock = await prisma.commentReplyLock.findUnique({
        where: { commentId: failCommentId },
      });
      assert.ok(retryLock);
    });

    it("should handle uncertain delivery (network timeout): RETAIN CommentReplyLock and block subsequent retry as DUPLICATE_COMMENT", async () => {
      const timeoutCommentId = `meta_timeout_comment_${testSuffix}`;
      const timeoutCommenterId = `user_timeout_${testSuffix}`;
      const now = getNowSeconds();

      // Temporarily mock /messages to throw a network error (Uncertain delivery)
      metaMessagesHandler = async () => {
        throw new Error("fetch failed: connection timed out");
      };

      const commentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: timeoutCommentId,
                  text: "What is the price?",
                  from: { id: timeoutCommenterId, username: "timeout_user" },
                  media: { id: `post_media_${testSuffix}` },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(commentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.results[0].status, "FAILED");
      assert.equal(body.results[0].skipReason, "UNCERTAIN_DELIVERY");

      // Verify DB execution marked FAILED with UNCERTAIN_DELIVERY skipReason
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: timeoutCommentId,
          },
        },
      });
      assert.ok(execution);
      assert.equal(execution.status, "FAILED");
      assert.match(execution.skipReason || "", /UNCERTAIN_DELIVERY/);

      // Verify CommentReplyLock was RETAINED to prevent duplicate DMs!
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId: timeoutCommentId },
      });
      assert.ok(lock);

      // Now restore /messages mock to succeed and retry the webhook (simulating Meta network retry)
      metaMessagesHandler = undefined;

      const retryRes = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(retryRes.status, 200);
      const retryBody = (await retryRes.json()) as any;
      // Retry MUST be blocked as duplicate because delivery was uncertain and DM may have been delivered!
      assert.equal(retryBody.results[0].status, "SKIPPED");
      assert.equal(retryBody.results[0].skipReason, "DUPLICATE_COMMENT");
    });

    it("should handle decryptToken() failure: mark execution FAILED, release lock safely, and include error in results", async () => {
      const decryptFailCommentId = `meta_decrypt_fail_${testSuffix}`;
      const decryptFailCommenterId = `user_decrypt_fail_${testSuffix}`;
      const now = getNowSeconds();

      // Temporarily set an invalid encrypted token on the account
      const originalToken = (
        await prisma.instagramAccount.findUnique({ where: { id: testInstagramAccountId } })
      )?.accessTokenEncrypted;

      await prisma.instagramAccount.update({
        where: { id: testInstagramAccountId },
        data: { accessTokenEncrypted: "invalid:corrupted:token" },
      });

      const commentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: decryptFailCommentId,
                  text: "What is the price?",
                  from: { id: decryptFailCommenterId, username: "buyer" },
                  media: { id: `post_media_${testSuffix}` },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(commentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.results[0].status, "FAILED");
      assert.match(body.results[0].skipReason, /Failed to decrypt access token/i);

      // Verify DB execution marked FAILED
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: decryptFailCommentId,
          },
        },
      });
      assert.ok(execution);
      assert.equal(execution.status, "FAILED");
      assert.match(execution.skipReason || "", /Failed to decrypt access token/i);

      // Verify CommentReplyLock was safely released so retry is possible once credentials are fixed
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId: decryptFailCommentId },
      });
      assert.equal(lock, null);

      // Restore original valid token
      await prisma.instagramAccount.update({
        where: { id: testInstagramAccountId },
        data: { accessTokenEncrypted: originalToken },
      });
    });

    it("should handle HTTP 429 rate limit: mark execution FAILED with RATE_LIMITED, release lock, and allow subsequent retry", async () => {
      const rateLimitCommentId = `meta_rate_limit_${testSuffix}`;
      const rateLimitCommenterId = `user_rate_limit_${testSuffix}`;
      const now = getNowSeconds();

      // Temporarily mock /messages to return HTTP 429 Too Many Requests
      metaMessagesHandler = async () =>
        new Response(
          JSON.stringify({
            error: {
              message: "Application request limit reached",
              type: "OAuthException",
              code: 4,
            },
          }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        );

      const commentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: rateLimitCommentId,
                  text: "What is the price?",
                  from: { id: rateLimitCommenterId, username: "shopper" },
                  media: { id: `post_media_${testSuffix}` },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(commentPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.results[0].status, "FAILED");
      assert.equal(body.results[0].skipReason, "RATE_LIMITED");

      // Verify DB execution marked FAILED with RATE_LIMITED
      const execution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: rateLimitCommentId,
          },
        },
      });
      assert.ok(execution);
      assert.equal(execution.status, "FAILED");
      assert.match(execution.skipReason || "", /RATE_LIMITED/);

      // Verify CommentReplyLock was RELEASED so it can be retried once rate limit window passes
      const lock = await prisma.commentReplyLock.findUnique({
        where: { commentId: rateLimitCommentId },
      });
      assert.equal(lock, null);

      // Now restore mock to succeed and retry
      metaMessagesHandler = undefined;

      const retryRes = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(retryRes.status, 200);
      const retryBody = (await retryRes.json()) as any;
      assert.equal(retryBody.results[0].status, "SUCCESS");

      const retryExecution = await prisma.automationExecution.findUnique({
        where: {
          automationRuleId_commentId: {
            automationRuleId: testRuleId,
            commentId: rateLimitCommentId,
          },
        },
      });
      assert.ok(retryExecution);
      assert.equal(retryExecution.status, "SUCCESS");
      assert.ok(retryExecution.messageId);
    });

    it("should enforce global duplicate protection preventing multiple rules from replying to the same comment", async () => {
      const globalCommentId = `meta_global_dup_${testSuffix}`;
      const globalCommenterId = `user_global_${testSuffix}`;
      const now = getNowSeconds();

      // Create a second active rule matching the same keyword
      const rule2 = await prisma.automationRule.create({
        data: {
          userId: testUserId,
          instagramAccountId: testInstagramAccountId,
          name: "Second Competing Rule",
          targetType: "ALL_POSTS",
          matchType: "CONTAINS_WORD",
          keywords: ["price"],
          dmMessageTemplate: "Second rule DM",
          priority: 99, // Higher priority
          isActive: true,
        },
      });

      const commentPayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            field: "comments",
            value: {
              id: globalCommentId,
              text: "Tell me the price please",
              from: {
                id: globalCommenterId,
                username: "shopper",
              },
              media: {
                id: `post_media_${testSuffix}`,
              },
              created_time: now,
            },
          },
        ],
      };

      const rawJson = JSON.stringify(commentPayload);
      const signature = signPayload(rawJson, appSecret);

      // 1. First webhook dispatch
      const res1 = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res1.status, 200);
      const body1 = (await res1.json()) as any;
      assert.equal(body1.processed, 1);
      assert.equal(body1.results[0].status, "SUCCESS");

      // Verify that exactly ONE execution exists across the entire database for this commentId
      const totalExecutions = await prisma.automationExecution.count({
        where: { commentId: globalCommentId },
      });
      assert.equal(totalExecutions, 1);

      // 2. Simulated concurrent or duplicate delivery of the exact same comment
      const res2 = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res2.status, 200);
      const body2 = (await res2.json()) as any;
      assert.equal(body2.results[0].status, "SKIPPED");
      assert.equal(body2.results[0].skipReason, "DUPLICATE_COMMENT");

      // Verify total executions remains strictly 1
      const totalExecutionsAfter = await prisma.automationExecution.count({
        where: { commentId: globalCommentId },
      });
      assert.equal(totalExecutionsAfter, 1);

      // Clean up second rule
      await prisma.automationRule.delete({ where: { id: rule2.id } });
    });
  });

  describe("4. Tenant Isolation & Unhandled Events", () => {
    const appSecret = "mock_webhook_secret_9876543210fedcba";
    const now = getNowSeconds();

    it("should ignore events for an unknown/unconnected Instagram account without error", async () => {
      const unknownAccountPayload = {
        object: "instagram",
        entry: [
          {
            id: "ig_scoped_completely_unknown_account_999",
            time: now,
            changes: [
              {
                field: "comments",
                value: {
                  id: `comment_alien_${testSuffix}`,
                  text: "Tell me the price",
                  from: { id: "alien_user" },
                  media: { id: "alien_media" },
                  created_time: now,
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(unknownAccountPayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.processed, 0); // 0 processed!
    });

    it("should ignore non-comment events (e.g. messages) without crashing", async () => {
      const messagePayload = {
        object: "instagram",
        entry: [
          {
            id: testIgScopedId,
            time: now,
            changes: [
              {
                field: "messages", // Not comments!
                value: {
                  mid: "m_123",
                  text: "Hello in DMs",
                },
              },
            ],
          },
        ],
      };

      const rawJson = JSON.stringify(messagePayload);
      const signature = signPayload(rawJson, appSecret);

      const res = await fetch(`${baseUrl}/api/webhooks/instagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
        },
        body: rawJson,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.processed, 0);
    });
  });
});
