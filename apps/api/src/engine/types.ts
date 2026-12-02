export type KeywordMatchType =
  | "EXACT"
  | "CONTAINS_WORD"
  | "CONTAINS_SUBSTRING"
  | "ANY_COMMENT";

export type PostTargeting =
  | { type: "ALL_POSTS" }
  | { type: "SPECIFIC_POSTS"; postIds: string[] };

export interface AutomationRuleTrigger {
  matchType: KeywordMatchType;
  keywords: string[];
  excludeKeywords?: string[];
  caseSensitive?: boolean;
}

export interface AutomationRuleCooldown {
  userCooldownMinutes?: number;
}

export interface AutomationRuleAction {
  type: "SEND_DM";
  dmMessageTemplate: string;
  dmCtaLabel?: string;
  dmCtaUrl?: string;
  publicReplyTemplate?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  instagramAccountId: string;
  isActive: boolean;
  priority?: number; // Higher number = higher precedence (default: 0)
  target: PostTargeting;
  trigger: AutomationRuleTrigger;
  cooldown?: AutomationRuleCooldown;
  action: AutomationRuleAction;
  createdAt: Date;
  updatedAt?: Date;
}

export interface RawMetaCommentValue {
  id: string;
  text: string;
  from?: {
    id: string;
    username?: string;
  };
  media?: {
    id: string;
    media_product_type?: string;
  };
  parent_id?: string;
  created_time?: number | string;
}

export interface RawMetaWebhookChange {
  field: string;
  value: RawMetaCommentValue;
}

export interface RawMetaWebhookEntry {
  id: string; // Instagram Account Scoped ID
  time?: number;
  changes: RawMetaWebhookChange[];
}

export interface NormalizedCommentEvent {
  commentId: string;
  mediaId: string;
  instagramAccountId: string;
  accountOwnerInstagramId?: string;
  commenterId: string;
  commenterUsername?: string;
  text: string;
  normalizedText: string;
  timestamp: Date;
  parentCommentId?: string;
  isReply: boolean;
  isLiveComment?: boolean;
  eventType?: "comments" | "live_comments";
}

export type EvaluationStatus =
  | "MATCHED"
  | "NO_MATCH"
  | "EXCLUDED_KEYWORD"
  | "TARGET_MISMATCH"
  | "ACCOUNT_MISMATCH"
  | "INACTIVE_RULE";

export interface RuleEvaluationResult {
  rule: AutomationRule;
  status: EvaluationStatus;
  matchedKeyword?: string;
  excludedKeyword?: string;
  reason?: string;
  specificityScore?: number;
}

export type ExecutionEligibility = "ELIGIBLE" | "SKIPPED";

export type SkipReason =
  | "NO_RULES_MATCHED"
  | "DUPLICATE_COMMENT"
  | "COOLDOWN_ACTIVE"
  | "SELF_COMMENT";

export interface EngineSelectionResult {
  normalizedComment: NormalizedCommentEvent;
  selectedRule: AutomationRule | null;
  evaluationStatus: EvaluationStatus | null;
  matchedKeyword?: string;
  executionStatus: ExecutionEligibility;
  skipReason?: SkipReason;
  evaluatedRules: RuleEvaluationResult[];
}

export interface ExecutionRecord {
  commentId: string;
  commenterId: string;
  commenterUsername?: string;
  ruleId: string;
  executedAt: Date;
}

export interface IExecutionHistoryStore {
  hasExecutedComment(commentId: string, ruleId?: string): Promise<boolean> | boolean;
  getLastExecutionTime(commenterId: string, ruleId: string): Promise<Date | null> | Date | null;
  recordExecution(record: ExecutionRecord): Promise<void> | void;
}
