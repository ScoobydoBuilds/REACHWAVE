import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeComment,
  normalizeText,
  matchesKeyword,
  isKeywordExcluded,
  InMemoryExecutionHistoryStore,
  evaluateRule,
  selectWinningRule,
  processCommentAutomation,
  type AutomationRule,
  type NormalizedCommentEvent,
  type RawMetaWebhookEntry,
} from "./index.js";

describe("Instagram Comment-to-DM Automation Engine", () => {
  let historyStore: InMemoryExecutionHistoryStore;

  const baseRule: AutomationRule = {
    id: "rule_default_1",
    name: "Default Link Rule",
    instagramAccountId: "ig_account_100",
    isActive: true,
    priority: 0,
    target: { type: "ALL_POSTS" },
    trigger: {
      matchType: "CONTAINS_WORD",
      keywords: ["link"],
    },
    action: {
      type: "SEND_DM",
      dmMessageTemplate: "Here is your link: https://looply.io",
    },
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };

  const sampleComment: NormalizedCommentEvent = {
    commentId: "c_12345",
    mediaId: "post_999",
    instagramAccountId: "ig_account_100",
    commenterId: "user_follower_1",
    commenterUsername: "johndoe",
    text: "Can you send the link please?",
    normalizedText: "can you send the link please?",
    timestamp: new Date("2026-11-20T10:00:00Z"),
    isReply: false,
  };

  beforeEach(() => {
    historyStore = new InMemoryExecutionHistoryStore();
  });

  describe("1. Comment Normalization", () => {
    it("should normalize raw text by trimming, collapsing spaces, and lowercasing", () => {
      const raw = "  SEND   \n\t  ME THE   LINK!  ";
      const normalized = normalizeText(raw);
      assert.equal(normalized, "send me the link!");
    });

    it("should parse Meta Webhook Entry format into a NormalizedCommentEvent", () => {
      const metaWebhookEntry: RawMetaWebhookEntry = {
        id: "ig_account_100",
        time: 1732100000,
        changes: [
          {
            field: "comments",
            value: {
              id: "meta_c_999",
              text: "  Interested in pricing!  ",
              from: {
                id: "user_ig_555",
                username: "sarah_k",
              },
              media: {
                id: "media_reel_888",
                media_product_type: "REELS",
              },
              created_time: 1732100000,
            },
          },
        ],
      };

      const result = normalizeComment(metaWebhookEntry);
      assert.equal(result.commentId, "meta_c_999");
      assert.equal(result.mediaId, "media_reel_888");
      assert.equal(result.instagramAccountId, "ig_account_100");
      assert.equal(result.commenterId, "user_ig_555");
      assert.equal(result.commenterUsername, "sarah_k");
      assert.equal(result.text, "  Interested in pricing!  ");
      assert.equal(result.normalizedText, "interested in pricing!");
      assert.equal(result.isReply, false);
      assert.equal(result.parentCommentId, undefined);
    });

    it("should correctly identify comment replies when parent_id exists", () => {
      const rawMetaReply = {
        id: "meta_c_reply_1",
        text: "Me too!",
        from: { id: "user_ig_666", username: "alex" },
        media: { id: "media_reel_888" },
        parent_id: "meta_c_999",
      };

      const result = normalizeComment(rawMetaReply, "ig_account_100");
      assert.equal(result.isReply, true);
      assert.equal(result.parentCommentId, "meta_c_999");
    });

    it("should throw descriptive errors when required comment fields are missing", () => {
      assert.throws(() => normalizeComment(null), /non-null object/);
      assert.throws(
        () => normalizeComment({ id: "c1", text: "Hello", from: { id: "1" } }),
        /media\.id/
      );
      assert.throws(
        () => normalizeComment({ id: "c1", text: "Hello", media: { id: "1" } }),
        /from\.id/
      );
      assert.throws(
        () => normalizeComment({ id: "c1", media: { id: "m1" }, from: { id: "u1" } }),
        /text/
      );
    });
  });

  describe("2. Keyword Matching Strategies", () => {
    describe("EXACT match", () => {
      it("should match exact comment text regardless of casing or extra outer whitespace", () => {
        assert.equal(matchesKeyword("PRICE", "price", "EXACT"), true);
        assert.equal(matchesKeyword("  Price  ", "price", "EXACT"), true);
        assert.equal(matchesKeyword("price", "price", "EXACT"), true);
      });

      it("should not match if additional words are present", () => {
        assert.equal(matchesKeyword("what is the price", "price", "EXACT"), false);
        assert.equal(matchesKeyword("price please", "price", "EXACT"), false);
      });

      it("should respect case sensitivity when configured", () => {
        assert.equal(matchesKeyword("Price", "Price", "EXACT", true), true);
        assert.equal(matchesKeyword("price", "Price", "EXACT", true), false);
      });
    });

    describe("CONTAINS_WORD match", () => {
      it("should match whole words surrounded by spaces or punctuation", () => {
        assert.equal(matchesKeyword("Please send the link now", "link", "CONTAINS_WORD"), true);
        assert.equal(matchesKeyword("Send link!", "link", "CONTAINS_WORD"), true);
        assert.equal(matchesKeyword("#link", "link", "CONTAINS_WORD"), true);
        assert.equal(matchesKeyword("Link, thanks", "link", "CONTAINS_WORD"), true);
        assert.equal(matchesKeyword("(link)", "link", "CONTAINS_WORD"), true);
      });

      it("should not match when the keyword is a substring of a larger word", () => {
        assert.equal(matchesKeyword("I am blinking", "link", "CONTAINS_WORD"), false);
        assert.equal(matchesKeyword("Check the hyperlink", "link", "CONTAINS_WORD"), false);
        assert.equal(matchesKeyword("linking together", "link", "CONTAINS_WORD"), false);
      });
    });

    describe("CONTAINS_SUBSTRING match", () => {
      it("should match inside larger words", () => {
        assert.equal(matchesKeyword("Check the hyperlink", "link", "CONTAINS_SUBSTRING"), true);
        assert.equal(matchesKeyword("Check out these prices", "price", "CONTAINS_SUBSTRING"), true);
        assert.equal(matchesKeyword("We are subscribing", "sub", "CONTAINS_SUBSTRING"), true);
      });

      it("should return false if substring is not present", () => {
        assert.equal(matchesKeyword("Hello world", "link", "CONTAINS_SUBSTRING"), false);
      });
    });

    describe("ANY_COMMENT match", () => {
      it("should match any non-empty comment text", () => {
        assert.equal(matchesKeyword("Literally anything!", "*", "ANY_COMMENT"), true);
        assert.equal(matchesKeyword("🔥", "*", "ANY_COMMENT"), true);
      });
    });
  });

  describe("3. Excluded Keywords", () => {
    it("should flag comments containing excluded words", () => {
      const result = isKeywordExcluded("This is a scam don't buy", ["scam", "spam"]);
      assert.equal(result.isExcluded, true);
      assert.equal(result.matchedExcludeKeyword, "scam");
    });

    it("should not exclude comments when excluded words are not present", () => {
      const result = isKeywordExcluded("Great product! Please send details", ["scam", "spam"]);
      assert.equal(result.isExcluded, false);
      assert.equal(result.matchedExcludeKeyword, undefined);
    });

    it("should not falsely trigger on words that contain the excluded word as a substring", () => {
      // "bad" is excluded, but "badge" should NOT be excluded
      const result = isKeywordExcluded("I love this badge!", ["bad"]);
      assert.equal(result.isExcluded, false);
    });

    it("should prevent automation rule from matching when an excluded keyword is present", () => {
      const ruleWithExclusion: AutomationRule = {
        ...baseRule,
        trigger: {
          matchType: "CONTAINS_WORD",
          keywords: ["link"],
          excludeKeywords: ["scam", "fake"],
        },
      };

      const commentWithExclusion: NormalizedCommentEvent = {
        ...sampleComment,
        text: "Send link, this looks like a scam",
      };

      const evaluation = evaluateRule(commentWithExclusion, ruleWithExclusion);
      assert.equal(evaluation.status, "EXCLUDED_KEYWORD");
      assert.equal(evaluation.excludedKeyword, "scam");
    });
  });

  describe("4. Post Targeting (Specific vs All Posts)", () => {
    it("should match a specific-post rule when mediaId matches", () => {
      const specificPostRule: AutomationRule = {
        ...baseRule,
        target: {
          type: "SPECIFIC_POSTS",
          postIds: ["post_999", "post_888"],
        },
      };

      const evaluation = evaluateRule(sampleComment, specificPostRule);
      assert.equal(evaluation.status, "MATCHED");
    });

    it("should reject with TARGET_MISMATCH when mediaId does not match specific-post rule", () => {
      const specificPostRule: AutomationRule = {
        ...baseRule,
        target: {
          type: "SPECIFIC_POSTS",
          postIds: ["post_other_1", "post_other_2"],
        },
      };

      const evaluation = evaluateRule(sampleComment, specificPostRule);
      assert.equal(evaluation.status, "TARGET_MISMATCH");
    });

    it("should match any post when target type is ALL_POSTS", () => {
      const allPostsRule: AutomationRule = {
        ...baseRule,
        target: { type: "ALL_POSTS" },
      };

      const evaluation = evaluateRule(sampleComment, allPostsRule);
      assert.equal(evaluation.status, "MATCHED");
    });
  });

  describe("5. Deterministic Rule Selection (Only One Winner)", () => {
    it("should prioritize specific-post rule over all-posts rule", () => {
      const allPostsRule: AutomationRule = {
        ...baseRule,
        id: "rule_all_posts",
        name: "Global Link Rule",
        target: { type: "ALL_POSTS" },
        trigger: { matchType: "CONTAINS_WORD", keywords: ["link"] },
      };

      const specificPostRule: AutomationRule = {
        ...baseRule,
        id: "rule_specific_post",
        name: "Post Specific Rule",
        target: { type: "SPECIFIC_POSTS", postIds: ["post_999"] },
        trigger: { matchType: "CONTAINS_WORD", keywords: ["link"] },
      };

      const eval1 = evaluateRule(sampleComment, allPostsRule);
      const eval2 = evaluateRule(sampleComment, specificPostRule);

      const winning = selectWinningRule([eval1, eval2]);
      assert.equal(winning?.rule.id, "rule_specific_post");

      // Verify reverse order in array still yields the same deterministic winner
      const winningReversed = selectWinningRule([eval2, eval1]);
      assert.equal(winningReversed?.rule.id, "rule_specific_post");
    });

    it("should prioritize EXACT match over CONTAINS_WORD and ANY_COMMENT", () => {
      const exactComment: NormalizedCommentEvent = {
        ...sampleComment,
        text: "GUIDE",
        normalizedText: "guide",
      };

      const exactRule: AutomationRule = {
        ...baseRule,
        id: "rule_exact",
        name: "Exact Guide",
        trigger: { matchType: "EXACT", keywords: ["guide"] },
      };

      const containsRule: AutomationRule = {
        ...baseRule,
        id: "rule_contains",
        name: "Contains Guide",
        trigger: { matchType: "CONTAINS_WORD", keywords: ["guide"] },
      };

      const anyRule: AutomationRule = {
        ...baseRule,
        id: "rule_any",
        name: "Any Comment Catch-all",
        trigger: { matchType: "ANY_COMMENT", keywords: [] },
      };

      const evals = [
        evaluateRule(exactComment, anyRule),
        evaluateRule(exactComment, containsRule),
        evaluateRule(exactComment, exactRule),
      ];

      const winning = selectWinningRule(evals);
      assert.equal(winning?.rule.id, "rule_exact");
    });

    it("should prioritize explicit higher user priority over default priority", () => {
      const ruleLowPriority: AutomationRule = {
        ...baseRule,
        id: "rule_low",
        priority: 1,
        trigger: { matchType: "CONTAINS_WORD", keywords: ["link"] },
      };

      const ruleHighPriority: AutomationRule = {
        ...baseRule,
        id: "rule_high",
        priority: 10,
        trigger: { matchType: "CONTAINS_WORD", keywords: ["link"] },
      };

      const evals = [
        evaluateRule(sampleComment, ruleLowPriority),
        evaluateRule(sampleComment, ruleHighPriority),
      ];

      const winning = selectWinningRule(evals);
      assert.equal(winning?.rule.id, "rule_high");
    });

    it("should use deterministic tie-breakers (createdAt and id) for identical scores", () => {
      const ruleOld: AutomationRule = {
        ...baseRule,
        id: "rule_a_old",
        createdAt: new Date("2026-01-01T00:00:00Z"),
      };

      const ruleNew: AutomationRule = {
        ...baseRule,
        id: "rule_b_new",
        createdAt: new Date("2026-06-01T00:00:00Z"),
      };

      const evals = [
        evaluateRule(sampleComment, ruleOld),
        evaluateRule(sampleComment, ruleNew),
      ];

      // Newer rule wins tie-breaker
      const winning = selectWinningRule(evals);
      assert.equal(winning?.rule.id, "rule_b_new");
    });
  });

  describe("6. Cooldown and Duplicate Execution Checks", () => {
    it("should mark winning rule as ELIGIBLE on first comment", async () => {
      const result = await processCommentAutomation(
        sampleComment,
        [baseRule],
        { historyStore, autoRecordExecution: true }
      );

      assert.equal(result.executionStatus, "ELIGIBLE");
      assert.equal(result.selectedRule?.id, baseRule.id);
      assert.equal(result.skipReason, undefined);
    });

    it("should prevent duplicate execution for the same comment ID", async () => {
      // First run: records execution
      await processCommentAutomation(sampleComment, [baseRule], {
        historyStore,
        autoRecordExecution: true,
      });

      // Second run with the same comment ID: should be skipped as DUPLICATE_COMMENT
      const duplicateResult = await processCommentAutomation(
        sampleComment,
        [baseRule],
        { historyStore }
      );

      assert.equal(duplicateResult.executionStatus, "SKIPPED");
      assert.equal(duplicateResult.skipReason, "DUPLICATE_COMMENT");
      assert.equal(duplicateResult.selectedRule?.id, baseRule.id);
    });

    it("should enforce user cooldown period when configured", async () => {
      const ruleWithCooldown: AutomationRule = {
        ...baseRule,
        id: "rule_cooldown",
        cooldown: {
          userCooldownMinutes: 60, // 1 hour cooldown
        },
      };

      const now = new Date("2026-11-20T12:00:00Z");

      // First comment by user_follower_1 at 12:00
      const firstComment: NormalizedCommentEvent = {
        ...sampleComment,
        commentId: "c_first_1",
      };

      const firstRun = await processCommentAutomation(
        firstComment,
        [ruleWithCooldown],
        { historyStore, autoRecordExecution: true, now }
      );
      assert.equal(firstRun.executionStatus, "ELIGIBLE");

      // Second comment by SAME user 15 minutes later (at 12:15)
      const secondComment: NormalizedCommentEvent = {
        ...sampleComment,
        commentId: "c_second_2",
      };

      const secondRun = await processCommentAutomation(
        secondComment,
        [ruleWithCooldown],
        { historyStore, now: new Date("2026-11-20T12:15:00Z") }
      );

      assert.equal(secondRun.executionStatus, "SKIPPED");
      assert.equal(secondRun.skipReason, "COOLDOWN_ACTIVE");

      // Third comment by SAME user after 61 minutes (at 13:01) -> Cooldown expired!
      const thirdComment: NormalizedCommentEvent = {
        ...sampleComment,
        commentId: "c_third_3",
      };

      const thirdRun = await processCommentAutomation(
        thirdComment,
        [ruleWithCooldown],
        { historyStore, now: new Date("2026-11-20T13:01:00Z") }
      );

      assert.equal(thirdRun.executionStatus, "ELIGIBLE");
    });

    it("should prevent self-commenting when the account owner comments on their own post", async () => {
      const selfComment: NormalizedCommentEvent = {
        ...sampleComment,
        commenterId: "ig_account_100", // Same as instagramAccountId!
      };

      const result = await processCommentAutomation(selfComment, [baseRule], {
        historyStore,
      });

      assert.equal(result.executionStatus, "SKIPPED");
      assert.equal(result.skipReason, "SELF_COMMENT");
    });

    it("should ignore inactive or paused rules", async () => {
      const inactiveRule: AutomationRule = {
        ...baseRule,
        isActive: false,
      };

      const result = await processCommentAutomation(sampleComment, [inactiveRule], {
        historyStore,
      });

      assert.equal(result.executionStatus, "SKIPPED");
      assert.equal(result.skipReason, "NO_RULES_MATCHED");
      assert.equal(result.selectedRule, null);
    });

    it("should ignore rules belonging to a different Instagram account", async () => {
      const otherAccountRule: AutomationRule = {
        ...baseRule,
        instagramAccountId: "ig_account_DIFFERENT",
      };

      const result = await processCommentAutomation(sampleComment, [otherAccountRule], {
        historyStore,
      });

      assert.equal(result.executionStatus, "SKIPPED");
      assert.equal(result.skipReason, "NO_RULES_MATCHED");
      assert.equal(result.selectedRule, null);
    });
  });
});
