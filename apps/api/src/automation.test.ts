process.env.NODE_ENV = "test";

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { prisma } from "./lib/prisma.js";

describe("Automation Management REST API (/api/automations)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();

  // User A (Owner of Account A & Rule A)
  const userAClerkId = `clerk_user_a_${testSuffix}`;
  let userAId: string;
  let igAccountAId: string;

  // User B (Attacker / Unrelated Tenant)
  const userBClerkId = `clerk_user_b_${testSuffix}`;
  let userBId: string;
  let igAccountBId: string;

  before(async () => {
    // 1. Seed User A and their Instagram Account
    const userA = await prisma.user.create({
      data: {
        clerkId: userAClerkId,
        email: `usera_${testSuffix}@looply.internal`,
        firstName: "User",
        lastName: "Alpha",
      },
    });
    userAId = userA.id;

    const igA = await prisma.instagramAccount.create({
      data: {
        userId: userAId,
        instagramId: `ig_scoped_a_${testSuffix}`,
        username: `business_a_${testSuffix}`,
      },
    });
    igAccountAId = igA.id;

    // 2. Seed User B and their Instagram Account
    const userB = await prisma.user.create({
      data: {
        clerkId: userBClerkId,
        email: `userb_${testSuffix}@looply.internal`,
        firstName: "User",
        lastName: "Beta",
      },
    });
    userBId = userB.id;

    const igB = await prisma.instagramAccount.create({
      data: {
        userId: userBId,
        instagramId: `ig_scoped_b_${testSuffix}`,
        username: `business_b_${testSuffix}`,
      },
    });
    igAccountBId = igB.id;

    // 3. Start ephemeral test server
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
    // Clean up test records (Cascade delete handles rules & accounts)
    try {
      await prisma.user.deleteMany({
        where: {
          id: { in: [userAId, userBId] },
        },
      });
    } catch {
      // Ignore cleanup error if already deleted
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await prisma.$disconnect();
    setTimeout(() => process.exit(0), 200);
  });

  describe("1. Authentication & Tenant Authorization", () => {
    it("should return 401 when request lacks authentication headers", async () => {
      const res = await fetch(`${baseUrl}/api/automations`);
      assert.equal(res.status, 401);

      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.error, /Unauthorized/i);
    });

    it("should return 401 when authenticated user does not exist in the database", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        headers: {
          "x-test-clerk-id": "clerk_non_existent_user_999",
        },
      });
      assert.equal(res.status, 401);

      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.error, /User account not found/i);
    });
  });

  describe("2. Input Validation (Zod)", () => {
    it("should return 400 when creating a rule with missing required fields", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify({
          // Missing name, dmMessageTemplate, instagramAccountId
        }),
      });

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.equal(body.error, "Validation failed");
      assert.ok(Array.isArray(body.details));
    });

    it("should return 400 when targetType is SPECIFIC_POSTS but targetPostIds is empty", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify({
          instagramAccountId: igAccountAId,
          name: "Invalid Specific Post Rule",
          targetType: "SPECIFIC_POSTS",
          targetPostIds: [], // Empty!
          matchType: "CONTAINS_WORD",
          keywords: ["link"],
          dmMessageTemplate: "Here is your link!",
        }),
      });

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.ok(
        body.details.some((d: any) => d.field === "targetPostIds")
      );
    });

    it("should return 400 when matchType is not ANY_COMMENT but keywords is empty", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify({
          instagramAccountId: igAccountAId,
          name: "No Keywords Rule",
          matchType: "EXACT",
          keywords: [], // Empty!
          dmMessageTemplate: "Here is your message!",
        }),
      });

      assert.equal(res.status, 400);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.ok(body.details.some((d: any) => d.field === "keywords"));
    });

    it("should return 400 when updating status with a non-boolean isActive", async () => {
      const res = await fetch(
        `${baseUrl}/api/automations/00000000-0000-0000-0000-000000000000/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-test-clerk-id": userAClerkId,
          },
          body: JSON.stringify({
            isActive: "not_a_boolean",
          }),
        }
      );

      assert.equal(res.status, 400);
    });
  });

  describe("3. Instagram Account Ownership Verification", () => {
    it("should return 403 when User A tries to create a rule for User B's Instagram account", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId, // User A authenticated
        },
        body: JSON.stringify({
          instagramAccountId: igAccountBId, // User B's account!
          name: "Hijacked Rule Attempt",
          matchType: "CONTAINS_WORD",
          keywords: ["steal"],
          dmMessageTemplate: "Unauthorized message",
        }),
      });

      assert.equal(res.status, 403);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.error, /do not have permission/i);
    });

    it("should return 403 when trying to create a rule for a non-existent Instagram account", async () => {
      const fakeAccountId = "00000000-0000-0000-0000-000000000000";
      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify({
          instagramAccountId: fakeAccountId,
          name: "Non-existent Account Rule",
          matchType: "CONTAINS_WORD",
          keywords: ["ghost"],
          dmMessageTemplate: "Ghost message",
        }),
      });

      assert.equal(res.status, 403);
    });
  });

  describe("4. CRUD Operations & Engine Model Mapping", () => {
    let createdRuleId: string;

    it("POST /api/automations — should create an automation rule successfully", async () => {
      const payload = {
        instagramAccountId: igAccountAId,
        name: "Pricing Inquiry DM",
        targetType: "ALL_POSTS",
        matchType: "CONTAINS_WORD",
        keywords: ["price", "cost", "pricing"],
        excludeKeywords: ["free", "spam"],
        priority: 5,
        userCooldownMinutes: 120,
        dmMessageTemplate: "Hey! Our plans start at $29/mo. Check it out: https://looply.io/pricing",
        publicReplyTemplate: "Just sent you a DM with our pricing! 📩",
      };

      const res = await fetch(`${baseUrl}/api/automations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify(payload),
      });

      assert.equal(res.status, 201);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.ok(body.data.id);
      assert.equal(body.data.name, payload.name);
      assert.equal(body.data.userId, userAId);
      assert.equal(body.data.instagramAccountId, igAccountAId);
      assert.equal(body.data.userCooldownMinutes, 120);

      // Verify engine domain model mapping
      assert.ok(body.engineRule);
      assert.equal(body.engineRule.id, body.data.id);
      assert.equal(body.engineRule.target.type, "ALL_POSTS");
      assert.equal(body.engineRule.trigger.matchType, "CONTAINS_WORD");
      assert.deepEqual(body.engineRule.trigger.keywords, payload.keywords);
      assert.deepEqual(body.engineRule.trigger.excludeKeywords, payload.excludeKeywords);
      assert.equal(body.engineRule.cooldown?.userCooldownMinutes, 120);
      assert.equal(body.engineRule.action.type, "SEND_DM");
      assert.equal(body.engineRule.action.dmMessageTemplate, payload.dmMessageTemplate);

      createdRuleId = body.data.id;
    });

    it("GET /api/automations — should list authenticated user's rules", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.count, 1);
      assert.equal(body.data[0].id, createdRuleId);
      assert.equal(body.data[0].instagramAccount.username, `business_a_${testSuffix}`);
    });

    it("GET /api/automations/:id — should retrieve specific rule", async () => {
      const res = await fetch(`${baseUrl}/api/automations/${createdRuleId}`, {
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.data.id, createdRuleId);
      assert.equal(body.data.name, "Pricing Inquiry DM");
      assert.ok(body.data.engineRule);
    });

    it("PATCH /api/automations/:id — should update rule attributes", async () => {
      const updatePayload = {
        name: "Updated Pricing VIP Flow",
        keywords: ["price", "vip"],
        priority: 10,
      };

      const res = await fetch(`${baseUrl}/api/automations/${createdRuleId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userAClerkId,
        },
        body: JSON.stringify(updatePayload),
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.data.name, "Updated Pricing VIP Flow");
      assert.equal(body.data.priority, 10);
      assert.deepEqual(body.data.keywords, ["price", "vip"]);
      assert.deepEqual(body.engineRule.trigger.keywords, ["price", "vip"]);
    });

    it("PATCH /api/automations/:id/status — should toggle active state", async () => {
      // 1. Pause rule
      const resPause = await fetch(
        `${baseUrl}/api/automations/${createdRuleId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-test-clerk-id": userAClerkId,
          },
          body: JSON.stringify({ isActive: false }),
        }
      );

      assert.equal(resPause.status, 200);
      const bodyPause = (await resPause.json()) as any;
      assert.equal(bodyPause.data.isActive, false);

      // 2. Reactivate rule
      const resActivate = await fetch(
        `${baseUrl}/api/automations/${createdRuleId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-test-clerk-id": userAClerkId,
          },
          body: JSON.stringify({ isActive: true }),
        }
      );

      assert.equal(resActivate.status, 200);
      const bodyActivate = (await resActivate.json()) as any;
      assert.equal(bodyActivate.data.isActive, true);
    });

    it("DELETE /api/automations/:id — should delete rule", async () => {
      const res = await fetch(`${baseUrl}/api/automations/${createdRuleId}`, {
        method: "DELETE",
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.match(body.message, /deleted successfully/i);

      // Verify rule no longer exists
      const resGet = await fetch(`${baseUrl}/api/automations/${createdRuleId}`, {
        headers: {
          "x-test-clerk-id": userAClerkId,
        },
      });
      assert.equal(resGet.status, 404);
    });
  });

  describe("5. Tenant Isolation & Cross-User Security", () => {
    let userARuleId: string;

    before(async () => {
      // Create a rule belonging to User A
      const rule = await prisma.automationRule.create({
        data: {
          userId: userAId,
          instagramAccountId: igAccountAId,
          name: "User A Private Rule",
          dmMessageTemplate: "Top Secret A",
          keywords: ["secret"],
        },
      });
      userARuleId = rule.id;
    });

    it("should prevent User B from reading User A's rule (returns 404)", async () => {
      const res = await fetch(`${baseUrl}/api/automations/${userARuleId}`, {
        headers: {
          "x-test-clerk-id": userBClerkId, // User B requesting User A's rule
        },
      });

      assert.equal(res.status, 404);
      const body = (await res.json()) as any;
      assert.equal(body.success, false);
      assert.match(body.error, /not found/i);
    });

    it("should prevent User B from listing User A's rules", async () => {
      const res = await fetch(`${baseUrl}/api/automations`, {
        headers: {
          "x-test-clerk-id": userBClerkId, // User B lists rules
        },
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as any;
      assert.equal(body.success, true);
      assert.equal(body.count, 0); // User B has 0 rules!
      assert.deepEqual(body.data, []);
    });

    it("should prevent User B from modifying User A's rule (returns 404)", async () => {
      const res = await fetch(`${baseUrl}/api/automations/${userARuleId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-test-clerk-id": userBClerkId, // User B
        },
        body: JSON.stringify({
          name: "Hacked Rule Name",
        }),
      });

      assert.equal(res.status, 404);
    });

    it("should prevent User B from toggling status on User A's rule (returns 404)", async () => {
      const res = await fetch(
        `${baseUrl}/api/automations/${userARuleId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-test-clerk-id": userBClerkId, // User B
          },
          body: JSON.stringify({ isActive: false }),
        }
      );

      assert.equal(res.status, 404);
    });

    it("should prevent User B from deleting User A's rule (returns 404)", async () => {
      const res = await fetch(`${baseUrl}/api/automations/${userARuleId}`, {
        method: "DELETE",
        headers: {
          "x-test-clerk-id": userBClerkId, // User B
        },
      });

      assert.equal(res.status, 404);

      // Verify User A's rule was NOT deleted
      const existing = await prisma.automationRule.findUnique({
        where: { id: userARuleId },
      });
      assert.ok(existing);
      assert.equal(existing.name, "User A Private Rule");
    });
  });
});
