process.env.NODE_ENV = "test";
process.env.META_GRAPH_API_VERSION = "v27.0";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { metaOAuthService, PrivateReplyError } from "./services/meta-oauth.service.js";
import { prisma } from "./lib/prisma.js";

describe("Rich DM CTA Button Cards (/api/automations & sendPrivateReply)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();
  const userClerkId = `clerk_cta_${testSuffix}`;
  let userId: string;
  let igAccountId: string;

  before(async () => {
    const user = await prisma.user.create({
      data: {
        clerkId: userClerkId,
        email: `cta_${testSuffix}@looply.internal`,
      },
    });
    userId = user.id;

    const account = await prisma.instagramAccount.create({
      data: {
        userId,
        instagramId: `ig_cta_${testSuffix}`,
        username: `cta_creator_${testSuffix}`,
      },
    });
    igAccountId = account.id;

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
      await prisma.user.deleteMany({ where: { id: userId } });
    } catch {
      // Ignore cleanup errors
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("validates CTA pair completeness, label max length (20), and http(s) URL", async () => {
    const missingUrl = await fetch(`${baseUrl}/api/automations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: igAccountId,
        name: "Missing URL CTA",
        keywords: ["link"],
        dmMessageTemplate: "Here you go!",
        dmCtaLabel: "Grab Guide",
      }),
    });
    assert.equal(missingUrl.status, 400);

    const tooLongLabel = await fetch(`${baseUrl}/api/automations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: igAccountId,
        name: "Too Long Label",
        keywords: ["link"],
        dmMessageTemplate: "Here you go!",
        dmCtaLabel: "This Button Label Exceeds 20",
        dmCtaUrl: "https://reachwave.in/guide",
      }),
    });
    assert.equal(tooLongLabel.status, 400);

    const invalidProto = await fetch(`${baseUrl}/api/automations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: igAccountId,
        name: "Invalid URL Scheme",
        keywords: ["link"],
        dmMessageTemplate: "Here you go!",
        dmCtaLabel: "Open Link",
        dmCtaUrl: "ftp://example.com/file",
      }),
    });
    assert.equal(invalidProto.status, 400);
  });

  it("creates rule with CTA button, returns ctaButton in simulator, and clears on update", async () => {
    const createRes = await fetch(`${baseUrl}/api/automations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: igAccountId,
        name: "Guide Card Rule",
        keywords: ["guide"],
        dmMessageTemplate: "Hey {{username}}, tap below to grab the guide!",
        dmCtaLabel: "Grab the Guide",
        dmCtaUrl: "https://reachwave.in/guide",
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = (await createRes.json()) as any;
    const ruleId = createdBody.data.id;
    assert.equal(createdBody.data.dmCtaLabel, "Grab the Guide");
    assert.equal(createdBody.data.dmCtaUrl, "https://reachwave.in/guide");

    const simRes = await fetch(`${baseUrl}/api/automations/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: igAccountId,
        commentText: "guide please",
        commenterUsername: "alex",
      }),
    });
    assert.equal(simRes.status, 200);
    const simBody = (await simRes.json()) as any;
    assert.deepEqual(simBody.data.selectedRule.ctaButton, {
      label: "Grab the Guide",
      url: "https://reachwave.in/guide",
    });

    const partialPatch = await fetch(`${baseUrl}/api/automations/${ruleId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        dmCtaUrl: "",
      }),
    });
    assert.equal(partialPatch.status, 400);

    const clearBoth = await fetch(`${baseUrl}/api/automations/${ruleId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userClerkId,
      },
      body: JSON.stringify({
        dmCtaLabel: null,
        dmCtaUrl: null,
      }),
    });
    assert.equal(clearBoth.status, 200);
    const clearedBody = (await clearBoth.json()) as any;
    assert.equal(clearedBody.data.dmCtaLabel, null);
    assert.equal(clearedBody.data.dmCtaUrl, null);
  });

  it("sends Meta Generic Template card and falls back to plain text on 4xx rejection", async () => {
    const originalFetch = globalThis.fetch;
    const sentPayloads: any[] = [];

    try {
      // 1. Happy path: Generic Template card accepted
      globalThis.fetch = async (_input: any, init?: any): Promise<Response> => {
        sentPayloads.push(JSON.parse(String(init?.body)));
        return new Response(
          JSON.stringify({ recipient_id: "ig_user_1", message_id: "mid_card_1" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const cardResult = await metaOAuthService.sendPrivateReply("17841400001", "tok_123", {
        commentId: "comment_card_1",
        messageText:
          "Hey @rahul! Thanks so much for commenting on this reel — tap the button below to access your free Notion template.",
        ctaButton: {
          label: "Grab the Guide",
          url: "https://reachwave.in/guide",
        },
      });

      assert.equal(cardResult.messageId, "mid_card_1");
      assert.equal(sentPayloads.length, 1);
      const cardMsg = sentPayloads[0].message;
      assert.equal(cardMsg.attachment.type, "template");
      assert.equal(cardMsg.attachment.payload.template_type, "generic");
      const element = cardMsg.attachment.payload.elements[0];
      assert.ok(element.title.length <= 80);
      assert.ok(!element.subtitle || element.subtitle.length <= 80);
      assert.equal(element.buttons[0].type, "web_url");
      assert.equal(element.buttons[0].title, "Grab the Guide");
      assert.equal(element.buttons[0].url, "https://reachwave.in/guide");

      // 2. Fallback path: 4xx definite failure on card -> automatic plain-text retry
      sentPayloads.length = 0;
      let attempt = 0;
      globalThis.fetch = async (_input: any, init?: any): Promise<Response> => {
        attempt++;
        sentPayloads.push(JSON.parse(String(init?.body)));
        if (attempt === 1) {
          return new Response(
            JSON.stringify({ error: { message: "Template unsupported", code: 100 } }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({ recipient_id: "ig_user_1", message_id: "mid_fallback_1" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const fallbackResult = await metaOAuthService.sendPrivateReply(
        "17841400001",
        "tok_123",
        {
          commentId: "comment_card_2",
          messageText: "Hey @rahul, here is your link!",
          ctaButton: {
            label: "Open Link",
            url: "https://reachwave.in/guide",
          },
        }
      );

      assert.equal(fallbackResult.messageId, "mid_fallback_1");
      assert.equal(sentPayloads.length, 2);
      assert.equal(
        sentPayloads[1].message.text,
        "Hey @rahul, here is your link!\n\nOpen Link: https://reachwave.in/guide"
      );

      // 3. No retry on 5xx uncertain delivery
      sentPayloads.length = 0;
      globalThis.fetch = async (_input: any, init?: any): Promise<Response> => {
        sentPayloads.push(JSON.parse(String(init?.body)));
        return new Response("Upstream error", { status: 502 });
      };

      await assert.rejects(
        () =>
          metaOAuthService.sendPrivateReply("17841400001", "tok_123", {
            commentId: "comment_card_3",
            messageText: "Hey!",
            ctaButton: {
              label: "Open Link",
              url: "https://reachwave.in/guide",
            },
          }),
        (err: unknown) => err instanceof PrivateReplyError && err.isUncertainDelivery
      );
      assert.equal(sentPayloads.length, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
