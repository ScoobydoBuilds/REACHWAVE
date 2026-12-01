import type { AutomationRule as PrismaAutomationRule } from "../generated/prisma/client.js";
import type {
  AutomationRule as EngineAutomationRule,
  KeywordMatchType,
  PostTargeting,
} from "./types.js";

/**
 * Maps a Prisma database AutomationRule record to the engine's internal domain interface.
 */
export function mapPrismaRuleToEngineRule(
  prismaRule: PrismaAutomationRule
): EngineAutomationRule {
  const target: PostTargeting =
    prismaRule.targetType === "SPECIFIC_POSTS"
      ? { type: "SPECIFIC_POSTS", postIds: prismaRule.targetPostIds }
      : { type: "ALL_POSTS" };

  return {
    id: prismaRule.id,
    name: prismaRule.name,
    instagramAccountId: prismaRule.instagramAccountId,
    isActive: prismaRule.isActive,
    priority: prismaRule.priority,
    target,
    trigger: {
      matchType: prismaRule.matchType as KeywordMatchType,
      keywords: prismaRule.keywords,
      excludeKeywords: prismaRule.excludeKeywords,
      caseSensitive: prismaRule.caseSensitive,
    },
    cooldown: prismaRule.userCooldownMinutes
      ? { userCooldownMinutes: prismaRule.userCooldownMinutes }
      : undefined,
    action: {
      type: "SEND_DM",
      dmMessageTemplate: prismaRule.dmMessageTemplate,
      dmCtaLabel: prismaRule.dmCtaLabel ?? undefined,
      dmCtaUrl: prismaRule.dmCtaUrl ?? undefined,
      publicReplyTemplate: prismaRule.publicReplyTemplate ?? undefined,
    },
    createdAt: prismaRule.createdAt,
    updatedAt: prismaRule.updatedAt,
  };
}
