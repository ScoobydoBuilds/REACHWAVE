process.env.NODE_ENV = "test";
process.env.META_GRAPH_API_VERSION = "v27.0";
process.env.TOKEN_ENCRYPTION_KEY = "test_encryption_key_32bytes_hex_looply!";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { encryptToken } from "./lib/crypto.js";
import { prisma } from "./lib/prisma.js";

describe("Instagram Account Media REST API (/api/instagram/accounts/:id/media)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();
  const userAClerkId = `clerk_media_a_${testSuffix}`;
  const userBClerkId = `clerk_media_b_${testSuffix}`;
  const igScopedId = `17841400000${testSuffix.slice(-6)}`;

  let userAId: string;
  let userBId: string;
  let accountAId: string;

  before(async () => {
    const userA = await prisma.user.create({
      data: {
        clerkId: userAClerkId,
        email: `media_a_${testSuffix}@looply.internal`,
      },
    });
    userAId = userA.id;

    const userB = await prisma.user.create({
      data: {
        clerkId: userBClerkId,
        email: `media_b_${testSuffix}@looply.internal`,
      },
    });
    userBId = userB.id;

    const accountA = await prisma.instagramAccount.create({
      data: {
        userId: userAId,
        instagramId: igScopedId,
        username: `media_creator_${testSuffix}`,
        accessTokenEncrypted: encryptToken("EAAG_test_media_token_123"),
        isActive: true,
      },
    });
    accountAId = accountA.id;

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
      // Ignore cleanup errors
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await fetch(`${baseUrl}/api/instagram/accounts/${accountAId}/media`);
    assert.equal(res.status, 401);
  });

  it("prevents another user from listing media of an account they do not own", async () => {
    const res = await fetch(`${baseUrl}/api/instagram/accounts/${accountAId}/media`, {
      headers: { "x-test-clerk-id": userBClerkId },
    });
    assert.equal(res.status, 404);
  });

  it("validates invalid limit parameter", async () => {
    const res = await fetch(
      `${baseUrl}/api/instagram/accounts/${accountAId}/media?limit=notanumber`,
      {
        headers: { "x-test-clerk-id": userAClerkId },
      }
    );
    assert.equal(res.status, 400);
  });

  it("fetches and normalizes posts and reels from Meta Graph API with pagination cursor", async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = "";
    let capturedAuth = "";

    try {
      globalThis.fetch = async (input: any, init?: any): Promise<Response> => {
        const urlStr = typeof input === "string" ? input : input.url;
        if (urlStr.startsWith("https://graph.facebook.com/")) {
          capturedUrl = urlStr;
          capturedAuth =
            init?.headers instanceof Headers
              ? init.headers.get("Authorization") || ""
              : init?.headers?.Authorization || "";
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: "18011111111",
                  caption: "Comment LINK for the free Notion guide",
                  media_type: "VIDEO",
                  media_product_type: "REELS",
                  media_url: "https://cdn.example.com/video.mp4",
                  thumbnail_url: "https://cdn.example.com/reel-thumb.jpg",
                  permalink: "https://www.instagram.com/reel/abc/",
                  timestamp: "2026-11-28T12:00:00+0000",
                },
                {
                  id: "18022222222",
                  caption: "New launch post",
                  media_type: "IMAGE",
                  media_product_type: "FEED",
                  media_url: "https://cdn.example.com/post.jpg",
                  permalink: "https://www.instagram.com/p/xyz/",
                  timestamp: "2026-11-27T10:00:00+0000",
                },
              ],
              paging: {
                cursors: { after: "cursor_page_2" },
                next: "https://graph.facebook.com/v27.0/next",
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      const res = await fetch(
        `${baseUrl}/api/instagram/accounts/${accountAId}/media?limit=12`,
        {
          headers: { "x-test-clerk-id": userAClerkId },
        }
      );

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.count, 2);
      assert.equal(body.nextCursor, "cursor_page_2");

      assert.ok(capturedUrl.includes(`/${igScopedId}/media`));
      assert.ok(capturedUrl.includes("limit=12"));
      assert.equal(capturedAuth, "Bearer EAAG_test_media_token_123");

      assert.equal(body.data[0].id, "18011111111");
      assert.equal(body.data[0].mediaProductType, "REELS");
      assert.equal(body.data[0].thumbnailUrl, "https://cdn.example.com/reel-thumb.jpg");

      assert.equal(body.data[1].id, "18022222222");
      assert.equal(body.data[1].thumbnailUrl, "https://cdn.example.com/post.jpg");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
