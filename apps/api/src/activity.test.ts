process.env.NODE_ENV = "test";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { prisma } from "./lib/prisma.js";

describe("Automation Activity REST API (/api/activity)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();

  const userAClerkId = `clerk_act_a_${testSuffix}`;
  let userAId: string;
  let igAccountA1Id: string;
  let igAccountA2Id: string;
  let ruleA1Id: string;
  let ruleA2Id: string;

  const userBClerkId = `clerk_act_b_${testSuffix}`;
  let userBId: string;
  let igAccountBId: string;
  let ruleBId: string;

  before(async () => {
    const userA = await prisma.user.create({
      data: {
        clerkId: userAClerkId,
        email: `act_a_${testSuffix}@looply.internal`,
        firstName: "Activity",
        lastName: "Alpha",
      },
    });
    userAId = userA.id;

    const igA1 = await prisma.instagramAccount.create({
      data: {
        userId: userAId,
        instagramId: `ig_act_a1_${testSuffix}`,
        username: `alpha_one_${testSuffix}`,
      },
    });
    igAccountA1Id = igA1.id;

    const igA2 = await prisma.instagramAccount.create({
      data: {
        userId: userAId,
        instagramId: `ig_act_a2_${testSuffix}`,
        username: `alpha_two_${testSuffix}`,
      },
    });
    igAccountA2Id = igA2.id;

    const ruleA1 = await prisma.automationRule.create({
      data: {
        userId: userAId,
        instagramAccountId: igAccountA1Id,
        name: "Rule One",
        keywords: ["link"],
        dmMessageTemplate: "Here is the link!",
      },
    });
    ruleA1Id = ruleA1.id;

    const ruleA2 = await prisma.automationRule.create({
      data: {
        userId: userAId,
        instagramAccountId: igAccountA2Id,
        name: "Rule Two",
        keywords: ["guide"],
        dmMessageTemplate: "Here is the guide!",
      },
    });
    ruleA2Id = ruleA2.id;

    const userB = await prisma.user.create({
      data: {
        clerkId: userBClerkId,
        email: `act_b_${testSuffix}@looply.internal`,
        firstName: "Activity",
        lastName: "Beta",
      },
    });
    userBId = userB.id;

    const igB = await prisma.instagramAccount.create({
      data: {
        userId: userBId,
        instagramId: `ig_act_b_${testSuffix}`,
        username: `beta_acc_${testSuffix}`,
      },
    });
    igAccountBId = igB.id;

    const ruleB = await prisma.automationRule.create({
      data: {
        userId: userBId,
        instagramAccountId: igAccountBId,
        name: "Tenant B Rule",
        keywords: ["secret"],
        dmMessageTemplate: "Secret DM",
      },
    });
    ruleBId = ruleB.id;

    const baseTime = Date.now();
    await prisma.automationExecution.createMany({
      data: [
        {
          automationRuleId: ruleA1Id,
          instagramAccountId: igAccountA1Id,
          commentId: `c_a1_1_${testSuffix}`,
          commenterId: "commenter_1",
          status: "SUCCESS",
          messageId: "msg_1",
          executedAt: new Date(baseTime - 3000),
        },
        {
          automationRuleId: ruleA1Id,
          instagramAccountId: igAccountA1Id,
          commentId: `c_a1_2_${testSuffix}`,
          commenterId: "commenter_2",
          status: "FAILED",
          skipReason: "Token expired",
          executedAt: new Date(baseTime - 2000),
        },
        {
          automationRuleId: ruleA2Id,
          instagramAccountId: igAccountA2Id,
          commentId: `c_a2_1_${testSuffix}`,
          commenterId: "commenter_3",
          commenterUsername: "rahul_dev",
          status: "SUCCESS",
          messageId: "msg_2",
          executedAt: new Date(baseTime - 1000),
        },
        {
          automationRuleId: ruleBId,
          instagramAccountId: igAccountBId,
          commentId: `c_b_1_${testSuffix}`,
          commenterId: "commenter_b",
          status: "SUCCESS",
          messageId: "msg_b",
          executedAt: new Date(baseTime),
        },
      ],
    });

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
    const res = await fetch(`${baseUrl}/api/activity`);
    assert.equal(res.status, 401);
  });

  it("validates invalid status, limit, and offset query parameters", async () => {
    const badStatus = await fetch(`${baseUrl}/api/activity?status=BOGUS`, {
      headers: { "x-test-clerk-id": userAClerkId },
    });
    assert.equal(badStatus.status, 400);

    const badLimit = await fetch(`${baseUrl}/api/activity?limit=abc`, {
      headers: { "x-test-clerk-id": userAClerkId },
    });
    assert.equal(badLimit.status, 400);

    const badOffset = await fetch(`${baseUrl}/api/activity?offset=xyz`, {
      headers: { "x-test-clerk-id": userAClerkId },
    });
    assert.equal(badOffset.status, 400);
  });

  it("returns tenant-isolated executions, summary totals, and per-rule stats", async () => {
    const res = await fetch(`${baseUrl}/api/activity`, {
      headers: { "x-test-clerk-id": userAClerkId },
    });
    assert.equal(res.status, 200);

    const body = (await res.json()) as any;
    assert.equal(body.success, true);
    assert.equal(body.count, 3);
    assert.equal(body.total, 3);
    assert.deepEqual(body.summary, {
      totalProcessed: 3,
      dmsSent: 2,
      failed: 1,
      skipped: 0,
      eligible: 0,
    });
    assert.deepEqual(body.byRule[ruleA1Id], {
      total: 2,
      sent: 1,
      failed: 1,
      skipped: 0,
    });
    assert.deepEqual(body.byRule[ruleA2Id], {
      total: 1,
      sent: 1,
      failed: 0,
      skipped: 0,
    });
    assert.equal(body.byRule[ruleBId], undefined);
    assert.equal(body.data[0].commentId, `c_a2_1_${testSuffix}`);
    assert.equal(body.data[0].commenterUsername, "rahul_dev");
    assert.equal(body.data[0].automationRule.name, "Rule Two");
  });

  it("supports status, instagramAccountId, automationRuleId, and pagination filters", async () => {
    const failedRes = await fetch(`${baseUrl}/api/activity?status=FAILED`, {
      headers: { "x-test-clerk-id": userAClerkId },
    });
    assert.equal(failedRes.status, 200);
    const failedBody = (await failedRes.json()) as any;
    assert.equal(failedBody.count, 1);
    assert.equal(failedBody.total, 1);
    assert.equal(failedBody.data[0].status, "FAILED");
    assert.equal(failedBody.data[0].skipReason, "Token expired");
    // Workspace summary retains full tenant counts even when status filter is applied
    assert.equal(failedBody.summary.totalProcessed, 3);
    assert.equal(failedBody.summary.dmsSent, 2);

    const accountRes = await fetch(
      `${baseUrl}/api/activity?instagramAccountId=${encodeURIComponent(igAccountA1Id)}&limit=1&offset=1`,
      {
        headers: { "x-test-clerk-id": userAClerkId },
      }
    );
    assert.equal(accountRes.status, 200);
    const accountBody = (await accountRes.json()) as any;
    assert.equal(accountBody.count, 1);
    assert.equal(accountBody.total, 2);
    assert.equal(accountBody.summary.totalProcessed, 2);
    assert.equal(accountBody.data[0].commentId, `c_a1_1_${testSuffix}`);

    const ruleRes = await fetch(
      `${baseUrl}/api/activity?automationRuleId=${encodeURIComponent(ruleA2Id)}`,
      {
        headers: { "x-test-clerk-id": userAClerkId },
      }
    );
    assert.equal(ruleRes.status, 200);
    const ruleBody = (await ruleRes.json()) as any;
    assert.equal(ruleBody.count, 1);
    assert.equal(ruleBody.data[0].automationRuleId, ruleA2Id);
  });
});
