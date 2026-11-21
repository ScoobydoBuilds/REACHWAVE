import type {
  AutomationRule,
  NormalizedCommentEvent,
  RuleEvaluationResult,
} from "./types.js";
import { isKeywordExcluded, matchesKeyword } from "./matcher.js";

/**
 * Evaluates whether a single automation rule applies to a normalized comment event.
 */
export function evaluateRule(
  comment: NormalizedCommentEvent,
  rule: AutomationRule
): RuleEvaluationResult {
  // 1. Check if rule is active
  if (!rule.isActive) {
    return {
      rule,
      status: "INACTIVE_RULE",
      reason: "Rule is paused or draft",
    };
  }

  // 2. Check Instagram Account Isolation
  if (rule.instagramAccountId && rule.instagramAccountId !== comment.instagramAccountId) {
    return {
      rule,
      status: "ACCOUNT_MISMATCH",
      reason: "Rule belongs to a different Instagram account",
    };
  }

  // 3. Post Targeting Check (Specific vs All Posts)
  if (rule.target.type === "SPECIFIC_POSTS") {
    if (!rule.target.postIds.includes(comment.mediaId)) {
      return {
        rule,
        status: "TARGET_MISMATCH",
        reason: `Comment mediaId '${comment.mediaId}' is not in targeted postIds`,
      };
    }
  }

  // 4. Excluded Keywords Check
  const exclusion = isKeywordExcluded(
    comment.text,
    rule.trigger.excludeKeywords,
    rule.trigger.caseSensitive
  );
  if (exclusion.isExcluded) {
    return {
      rule,
      status: "EXCLUDED_KEYWORD",
      excludedKeyword: exclusion.matchedExcludeKeyword,
      reason: `Comment contains excluded keyword '${exclusion.matchedExcludeKeyword}'`,
    };
  }

  // 5. Positive Trigger Matching
  const { matchType, keywords, caseSensitive } = rule.trigger;

  if (matchType === "ANY_COMMENT") {
    return {
      rule,
      status: "MATCHED",
      matchedKeyword: "*",
      reason: "Matched ANY_COMMENT trigger",
    };
  }

  if (!keywords || keywords.length === 0) {
    return {
      rule,
      status: "NO_MATCH",
      reason: "Rule trigger has no keywords configured",
    };
  }

  for (const keyword of keywords) {
    if (matchesKeyword(comment.text, keyword, matchType, caseSensitive)) {
      return {
        rule,
        status: "MATCHED",
        matchedKeyword: keyword,
        reason: `Matched keyword '${keyword}' using '${matchType}'`,
      };
    }
  }

  return {
    rule,
    status: "NO_MATCH",
    reason: "No trigger keywords matched comment text",
  };
}

/**
 * Calculates a deterministic specificity score for a matched rule.
 * Higher score = higher precedence in deterministic rule selection.
 *
 * Scoring Breakdown:
 * 1. User Priority: (priority ?? 0) * 10,000
 * 2. Target Specificity: Specific Post (+1,000) vs All Posts (+0)
 * 3. Match Specificity:
 *    - EXACT: +400
 *    - CONTAINS_WORD: +300
 *    - CONTAINS_SUBSTRING: +200
 *    - ANY_COMMENT: +100
 * 4. Matched Keyword Quality: Length of matched keyword (up to 50 pts)
 */
export function calculateRuleSpecificityScore(
  result: RuleEvaluationResult
): number {
  if (result.status !== "MATCHED") {
    return -1;
  }

  const { rule, matchedKeyword } = result;

  const userPriority = (rule.priority ?? 0) * 10000;
  const targetScore = rule.target.type === "SPECIFIC_POSTS" ? 1000 : 0;

  let matchTypeScore = 0;
  switch (rule.trigger.matchType) {
    case "EXACT":
      matchTypeScore = 400;
      break;
    case "CONTAINS_WORD":
      matchTypeScore = 300;
      break;
    case "CONTAINS_SUBSTRING":
      matchTypeScore = 200;
      break;
    case "ANY_COMMENT":
      matchTypeScore = 100;
      break;
  }

  const keywordLengthScore = matchedKeyword
    ? Math.min(matchedKeyword.length, 50)
    : 0;

  return userPriority + targetScore + matchTypeScore + keywordLengthScore;
}

/**
 * Selects the single winning rule from evaluated results deterministically.
 * Only one rule should win for each comment.
 *
 * Sorting Order (Strict & Deterministic):
 * 1. Specificity score descending (Priority -> Post Specificity -> Match Type -> Keyword length)
 * 2. Creation date descending (more recent rule wins)
 * 3. Rule ID ascending (lexicographical tie-breaker)
 */
export function selectWinningRule(
  evaluatedResults: RuleEvaluationResult[]
): RuleEvaluationResult | null {
  const matched = evaluatedResults.filter((r) => r.status === "MATCHED");
  if (matched.length === 0) {
    return null;
  }

  if (matched.length === 1) {
    return matched[0];
  }

  // Attach specificity scores
  for (const item of matched) {
    item.specificityScore = calculateRuleSpecificityScore(item);
  }

  // Sort deterministically
  matched.sort((a, b) => {
    const scoreDiff = (b.specificityScore ?? 0) - (a.specificityScore ?? 0);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }

    // Tie-breaker 1: CreatedAt timestamp (newer rule wins)
    const timeA = a.rule.createdAt ? a.rule.createdAt.getTime() : 0;
    const timeB = b.rule.createdAt ? b.rule.createdAt.getTime() : 0;
    const timeDiff = timeB - timeA;
    if (timeDiff !== 0) {
      return timeDiff;
    }

    // Tie-breaker 2: Lexicographical ID comparison (100% deterministic guarantee)
    return a.rule.id.localeCompare(b.rule.id);
  });

  return matched[0];
}
