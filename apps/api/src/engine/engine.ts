import type {
  AutomationRule,
  EngineSelectionResult,
  IExecutionHistoryStore,
  NormalizedCommentEvent,
  RuleEvaluationResult,
} from "./types.js";
import { normalizeComment } from "./normalizer.js";
import { evaluateRule, selectWinningRule } from "./evaluator.js";

export interface EngineProcessOptions {
  historyStore?: IExecutionHistoryStore;
  autoRecordExecution?: boolean;
  fallbackAccountId?: string;
  now?: Date;
}

/**
 * Evaluates an incoming Instagram comment against active automation rules,
 * deterministically selects a single winning rule, and validates cooldown
 * and duplicate execution constraints.
 */
export async function processCommentAutomation(
  commentInput: unknown,
  rules: AutomationRule[],
  options: EngineProcessOptions = {}
): Promise<EngineSelectionResult> {
  const { historyStore, autoRecordExecution = false, fallbackAccountId, now = new Date() } = options;

  // 1. Normalize comment event
  const normalizedComment: NormalizedCommentEvent =
    "normalizedText" in (commentInput as Record<string, unknown>)
      ? (commentInput as NormalizedCommentEvent)
      : normalizeComment(commentInput, fallbackAccountId);

  // 2. Evaluate all rules
  const evaluatedRules: RuleEvaluationResult[] = rules.map((rule) =>
    evaluateRule(normalizedComment, rule)
  );

  // 3. Select single winning rule deterministically
  const winningResult = selectWinningRule(evaluatedRules);

  if (!winningResult) {
    return {
      normalizedComment,
      selectedRule: null,
      evaluationStatus: null,
      executionStatus: "SKIPPED",
      skipReason: "NO_RULES_MATCHED",
      evaluatedRules,
    };
  }

  const winningRule = winningResult.rule;

  // 4. Guard against self-commenting (Account owner commenting on their own post)
  const ownerInstagramId =
    normalizedComment.accountOwnerInstagramId ||
    normalizedComment.instagramAccountId;
  if (
    normalizedComment.commenterId &&
    ownerInstagramId &&
    normalizedComment.commenterId === ownerInstagramId
  ) {
    return {
      normalizedComment,
      selectedRule: winningRule,
      evaluationStatus: winningResult.status,
      matchedKeyword: winningResult.matchedKeyword,
      executionStatus: "SKIPPED",
      skipReason: "SELF_COMMENT",
      evaluatedRules,
    };
  }

  // 5. Check duplicate comment execution (if history store provided)
  if (historyStore) {
    const isDuplicate = await historyStore.hasExecutedComment(
      normalizedComment.commentId,
      winningRule.id
    );

    if (isDuplicate) {
      return {
        normalizedComment,
        selectedRule: winningRule,
        evaluationStatus: winningResult.status,
        matchedKeyword: winningResult.matchedKeyword,
        executionStatus: "SKIPPED",
        skipReason: "DUPLICATE_COMMENT",
        evaluatedRules,
      };
    }

    // 6. Check user cooldown (if configured on winning rule)
    const cooldownMinutes = winningRule.cooldown?.userCooldownMinutes;
    if (cooldownMinutes && cooldownMinutes > 0) {
      const lastExecution = await historyStore.getLastExecutionTime(
        normalizedComment.commenterId,
        winningRule.id
      );

      if (lastExecution) {
        const elapsedMinutes =
          (now.getTime() - lastExecution.getTime()) / (1000 * 60);

        if (elapsedMinutes < cooldownMinutes) {
          return {
            normalizedComment,
            selectedRule: winningRule,
            evaluationStatus: winningResult.status,
            matchedKeyword: winningResult.matchedKeyword,
            executionStatus: "SKIPPED",
            skipReason: "COOLDOWN_ACTIVE",
            evaluatedRules,
          };
        }
      }
    }

    // 7. Auto-record execution if requested
    if (autoRecordExecution) {
      await historyStore.recordExecution({
        commentId: normalizedComment.commentId,
        commenterId: normalizedComment.commenterId,
        commenterUsername: normalizedComment.commenterUsername,
        ruleId: winningRule.id,
        executedAt: now,
      });
    }
  }

  // 8. Winning rule is fully eligible for execution
  return {
    normalizedComment,
    selectedRule: winningRule,
    evaluationStatus: winningResult.status,
    matchedKeyword: winningResult.matchedKeyword,
    executionStatus: "ELIGIBLE",
    evaluatedRules,
  };
}
