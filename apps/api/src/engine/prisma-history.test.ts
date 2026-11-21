import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../lib/prisma.js";
import {
  PrismaExecutionHistoryStore,
  mapPrismaRuleToEngineRule,
  processCommentAutomation,
  type NormalizedCommentEvent,
} from "./index.js";

describe("Prisma-Backed ExecutionHistoryStore Integration Tests", () => {
  let historyStore: PrismaExecutionHistoryStore;
  let testUserId: string;
  let testInstagramAccountId: string;
  let testRuleId: string;

  const testSuffix = Date.now().toString();
  const testUserClerkId = `clerk_test_prisma_history_${testSuffix}`;
  const testEmail = `prisma-history-${testSuffix}@looply.internal`;
  const testIgId = `ig_scoped_${testSuffix}`;

  before(async () => {
    historyStore = new PrismaExecutionHistoryStore(prisma);

    // 1. Create a test User
    const user = await prisma.user.create({
      data: {
        clerkId: testUserClerkId,
        email: testEmail,
        firstName: "History",
        lastName: "Tester",
      },
    });
    testUserId = user.id;

    // 2. Create a test InstagramAccount
    const igAccount = await prisma.instagramAccount.create({
      data: {
        userId: testUserId,
        instagramId: testIgId,
        username: `tester_${testSuffix}`,
      },
    });
    testInstagramAccountId = igAccount.id;

    // 3. Create a test AutomationRule
    const rule = await prisma.automationRule.create({
      data: {
        userId: testUserId,
        instagramAccountId: testInstagramAccountId,
        name: "Test Pricing Automation",
        targetType: "ALL_POSTS",
        matchType: "CONTAINS_WORD",
        keywords: ["price", "pricing"],
        userCooldownMinutes: 30,
        dmMessageTemplate: "Pricing starts at $29/mo: https://looply.io/pricing",
      },
    });
    testRuleId = rule.id;
  });

  after(async () => {
    try {
      // Cascade delete removes executions and rules automatically
      if (testUserId) {
        await prisma.user.delete({
          where: { id: testUserId },
        });
      }
    } catch {
      // Ignore cleanup error if already deleted
    } finally {
      await prisma.$disconnect();
      setTimeout(() => process.exit(0), 200);
    }
  });

  it("should return false for hasExecutedComment before recording", async () => {
    const hasExecuted = await historyStore.hasExecutedComment(
      `comment_fresh_${testSuffix}`,
      testRuleId
    );
    assert.equal(hasExecuted, false);
  });

  it("should persist execution and return true for hasExecutedComment across separate store instances", async () => {
    const commentId = `comment_persist_${testSuffix}`;
    const commenterId = `user_commenter_${testSuffix}`;
    const executedAt = new Date();

    // Record via current store instance
    await historyStore.recordExecution({
      commentId,
      commenterId,
      ruleId: testRuleId,
      executedAt,
    });

    // Create a brand new store instance (simulating server restart)
    const newStoreInstance = new PrismaExecutionHistoryStore(prisma);
    const hasExecuted = await newStoreInstance.hasExecutedComment(commentId, testRuleId);
    assert.equal(hasExecuted, true);
  });

  it("should retrieve the most recent execution timestamp for user cooldown checks", async () => {
    const commenterId = `user_cooldown_${testSuffix}`;
    const timeFirst = new Date("2026-11-20T10:00:00Z");
    const timeSecond = new Date("2026-11-20T10:15:00Z");

    await historyStore.recordExecution({
      commentId: `comment_cd_1_${testSuffix}`,
      commenterId,
      ruleId: testRuleId,
      executedAt: timeFirst,
    });

    let latest = await historyStore.getLastExecutionTime(commenterId, testRuleId);
    assert.ok(latest);
    assert.equal(latest.toISOString(), timeFirst.toISOString());

    // Record second execution with a later timestamp
    await historyStore.recordExecution({
      commentId: `comment_cd_2_${testSuffix}`,
      commenterId,
      ruleId: testRuleId,
      executedAt: timeSecond,
    });

    latest = await historyStore.getLastExecutionTime(commenterId, testRuleId);
    assert.ok(latest);
    assert.equal(latest.toISOString(), timeSecond.toISOString());
  });

  it("should handle concurrent execution records safely via database unique constraints", async () => {
    const concurrentCommentId = `comment_concurrent_${testSuffix}`;
    const commenterId = `user_concurrent_${testSuffix}`;

    // Execute 5 concurrent upsert operations simultaneously
    const operations = Array.from({ length: 5 }, () =>
      historyStore.recordExecution({
        commentId: concurrentCommentId,
        commenterId,
        ruleId: testRuleId,
        executedAt: new Date(),
      })
    );

    // All promises must resolve cleanly without failing on unique constraint violations
    await Promise.all(operations);

    // Verify exactly one record exists in PostgreSQL
    const executionCount = await prisma.automationExecution.count({
      where: {
        automationRuleId: testRuleId,
        commentId: concurrentCommentId,
      },
    });

    assert.equal(executionCount, 1);
  });

  it("should integrate with processCommentAutomation to enforce duplicate checks and cooldowns with DB store", async () => {
    const dbRule = await prisma.automationRule.findUniqueOrThrow({
      where: { id: testRuleId },
    });
    const engineRule = mapPrismaRuleToEngineRule(dbRule);

    const testCommenter = `commenter_e2e_${testSuffix}`;
    const comment1: NormalizedCommentEvent = {
      commentId: `comment_e2e_1_${testSuffix}`,
      mediaId: "media_post_1",
      instagramAccountId: testInstagramAccountId,
      commenterId: testCommenter,
      text: "What is the price?",
      normalizedText: "what is the price?",
      timestamp: new Date("2026-11-20T12:00:00Z"),
      isReply: false,
    };

    // First comment -> ELIGIBLE and auto-recorded
    const res1 = await processCommentAutomation(comment1, [engineRule], {
      historyStore,
      autoRecordExecution: true,
      now: new Date("2026-11-20T12:00:00Z"),
    });
    assert.equal(res1.executionStatus, "ELIGIBLE");

    // Exact same comment ID again -> DUPLICATE_COMMENT
    const resDuplicate = await processCommentAutomation(comment1, [engineRule], {
      historyStore,
      now: new Date("2026-11-20T12:05:00Z"),
    });
    assert.equal(resDuplicate.executionStatus, "SKIPPED");
    assert.equal(resDuplicate.skipReason, "DUPLICATE_COMMENT");

    // New comment from same commenter within 30-minute cooldown -> COOLDOWN_ACTIVE
    const comment2: NormalizedCommentEvent = {
      commentId: `comment_e2e_2_${testSuffix}`,
      mediaId: "media_post_1",
      instagramAccountId: testInstagramAccountId,
      commenterId: testCommenter,
      text: "Tell me the price please!",
      normalizedText: "tell me the price please!",
      timestamp: new Date("2026-11-20T12:15:00Z"),
      isReply: false,
    };

    const resCooldown = await processCommentAutomation(comment2, [engineRule], {
      historyStore,
      now: new Date("2026-11-20T12:15:00Z"), // 15 mins later (cooldown is 30 mins)
    });
    assert.equal(resCooldown.executionStatus, "SKIPPED");
    assert.equal(resCooldown.skipReason, "COOLDOWN_ACTIVE");

    // Comment from same commenter after 35 minutes -> ELIGIBLE
    const comment3: NormalizedCommentEvent = {
      commentId: `comment_e2e_3_${testSuffix}`,
      mediaId: "media_post_1",
      instagramAccountId: testInstagramAccountId,
      commenterId: testCommenter,
      text: "Can I get pricing details?",
      normalizedText: "can i get pricing details?",
      timestamp: new Date("2026-11-20T12:35:00Z"),
      isReply: false,
    };

    const resCooldownExpired = await processCommentAutomation(comment3, [engineRule], {
      historyStore,
      autoRecordExecution: true,
      now: new Date("2026-11-20T12:35:00Z"), // 35 mins later
    });
    assert.equal(resCooldownExpired.executionStatus, "ELIGIBLE");
  });
});
