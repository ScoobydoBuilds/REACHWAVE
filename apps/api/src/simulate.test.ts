process.env.NODE_ENV = "test";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { renderAutomationTemplate } from "./engine/template.js";
import { prisma } from "./lib/prisma.js";

describe("Automation Template & Simulator (/api/automations/simulate)", () => {
  let server: Server;
  let baseUrl: string;
  let app: any;

  const testSuffix = Date.now().toString();
  const userAClerkId = `clerk_sim_a_${testSuffix}`;
  const userBClerkId = `clerk_sim_b_${testSuffix}`;

  let userAId: string;
  let userBId: string;
  let accountAId: string;
  let ruleLinkId: string;
  let rulePausedId: string;

  before(async () => {
    const userA = await prisma.user.create({
      data: {
        clerkId: userAClerkId,
        email: `sim_a_${testSuffix}@looply.internal`,
      },
    });
    userAId = userA.id;

    const userB = await prisma.user.create({
      data: {
        clerkId: userBClerkId,
        email: `sim_b_${testSuffix}@looply.internal`,
      },
    });
    userBId = userB.id;

    const accountA = await prisma.instagramAccount.create({
      data: {
        userId: userAId,
        instagramId: `ig_sim_${testSuffix}`,
        username: `sim_creator_${testSuffix}`,
      },
    });
    accountAId = accountA.id;

    const ruleLink = await prisma.automationRule.create({
      data: {
        userId: userAId,
        instagramAccountId: accountAId,
        name: "Reel Link Drop",
        targetType: "SPECIFIC_POSTS",
        targetPostIds: ["1800001"],
        matchType: "CONTAINS_WORD",
        keywords: ["link"],
        excludeKeywords: ["spam"],
        priority: 10,
        dmMessageTemplate: "Hey {{username}}, here is your guide!",
        publicReplyTemplate: "Sent to {{ username }}!",
        isActive: true,
      },
    });
    ruleLinkId = ruleLink.id;

    const rulePaused = await prisma.automationRule.create({
      data: {
        userId: userAId,
        instagramAccountId: accountAId,
        name: "Paused Rule",
        targetType: "ALL_POSTS",
        targetPostIds: [],
        matchType: "ANY_COMMENT",
        keywords: [],
        excludeKeywords: [],
        priority: 1,
        dmMessageTemplate: "Should not trigger",
        isActive: false,
      },
    });
    rulePausedId = rulePaused.id;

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

  it("renders {{username}} safely with handle normalization and fallback", () => {
    assert.equal(
      renderAutomationTemplate("Hey {{username}}, check this out!", {
        username: "rahul_dev",
      }),
      "Hey @rahul_dev, check this out!"
    );
    assert.equal(
      renderAutomationTemplate("Hi {{ username }}!", { username: "@rahul_dev" }),
      "Hi @rahul_dev!"
    );
    assert.equal(
      renderAutomationTemplate("Hey {{username}}!", {}),
      "Hey there!"
    );
  });

  it("rejects unauthenticated and unauthorized cross-tenant simulate requests", async () => {
    const unauth = await fetch(`${baseUrl}/api/automations/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instagramAccountId: accountAId,
        commentText: "link",
      }),
    });
    assert.equal(unauth.status, 401);

    const crossTenant = await fetch(`${baseUrl}/api/automations/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userBClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: accountAId,
        commentText: "link",
      }),
    });
    assert.equal(crossTenant.status, 403);
  });

  it("simulates matching rule, renders {{username}}, and persists zero executions", async () => {
    const res = await fetch(`${baseUrl}/api/automations/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userAClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: accountAId,
        commentText: "Send LINK please",
        mediaId: "1800001",
        commenterUsername: "@priya_k",
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.success, true);
    assert.equal(body.data.executionStatus, "ELIGIBLE");
    assert.equal(body.data.matchedKeyword, "link");
    assert.equal(body.data.selectedRule.id, ruleLinkId);
    assert.equal(
      body.data.selectedRule.renderedDm,
      "Hey @priya_k, here is your guide!"
    );
    assert.equal(
      body.data.selectedRule.renderedPublicReply,
      "Sent to @priya_k!"
    );

    const pausedEval = body.data.evaluatedRules.find(
      (r: any) => r.ruleId === rulePausedId
    );
    assert.equal(pausedEval.status, "INACTIVE_RULE");

    const executionCount = await prisma.automationExecution.count({
      where: { automationRuleId: ruleLinkId },
    });
    assert.equal(executionCount, 0);
  });

  it("reports skipped state when exclude keywords or post targeting block a match", async () => {
    const res = await fetch(`${baseUrl}/api/automations/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": userAClerkId,
      },
      body: JSON.stringify({
        instagramAccountId: accountAId,
        commentText: "spam link",
        mediaId: "1800001",
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.data.executionStatus, "SKIPPED");
    assert.equal(body.data.skipReason, "NO_RULES_MATCHED");
    assert.equal(body.data.selectedRule, null);
    const linkEval = body.data.evaluatedRules.find(
      (r: any) => r.ruleId === ruleLinkId
    );
    assert.equal(linkEval.status, "EXCLUDED_KEYWORD");
    assert.equal(linkEval.excludedKeyword, "spam");
  });
});
