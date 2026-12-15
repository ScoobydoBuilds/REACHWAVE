import { prisma } from "../lib/prisma.js";
import { mapPrismaRuleToEngineRule } from "../engine/rule-mapper.js";
import { processCommentAutomation } from "../engine/engine.js";
import { renderAutomationTemplate } from "../engine/template.js";
import type {
  CreateAutomationInput,
  SimulateAutomationInput,
  UpdateAutomationInput,
} from "../schemas/automation.schema.js";

export class AutomationService {
  /**
   * Checks dmCtaUrl protocol, private/loopback host safety, and hostname/parent domains
   * against the admin BlockedDomain list.
   */
  async assertCtaUrlNotBlocked(dmCtaUrl?: string | null): Promise<void> {
    if (!dmCtaUrl || !dmCtaUrl.trim()) {
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(dmCtaUrl.trim());
    } catch {
      const err = new Error("Invalid CTA destination URL");
      (err as any).statusCode = 400;
      throw err;
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      const err = new Error("CTA destination URL must use http:// or https://");
      (err as any).statusCode = 400;
      throw err;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    const disallowedInternalHosts = new Set([
      "",
      "localhost",
      "127.0.0.1",
      "0.0.0.0",
      "::1",
      "[::1]",
      "169.254.169.254",
      "metadata.google.internal",
    ]);

    if (disallowedInternalHosts.has(hostname) || hostname.endsWith(".localhost")) {
      const err = new Error("CTA destination URL must point to a public internet domain");
      (err as any).statusCode = 400;
      throw err;
    }

    const blockedRows = await prisma.blockedDomain.findMany({
      select: { domain: true },
    });

    for (const row of blockedRows) {
      const blocked = row.domain.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
      if (blocked && (hostname === blocked || hostname.endsWith(`.${blocked}`))) {
        const err = new Error(
          `CTA destination domain "${hostname}" is blocked by security policy`
        );
        (err as any).statusCode = 400;
        throw err;
      }
    }
  }

  /**
   * Verifies that the Instagram account exists and belongs to the authenticated user.
   */
  async verifyInstagramAccountOwnership(
    userId: string,
    instagramAccountId: string
  ): Promise<boolean> {
    const account = await prisma.instagramAccount.findFirst({
      where: {
        id: instagramAccountId,
        userId,
      },
      select: { id: true },
    });

    return account !== null;
  }

  /**
   * Creates a new automation rule for the authenticated user after verifying account ownership.
   */
  async createAutomation(userId: string, input: CreateAutomationInput) {
    const isOwner = await this.verifyInstagramAccountOwnership(
      userId,
      input.instagramAccountId
    );

    if (!isOwner) {
      const error = new Error(
        "Forbidden: You do not have permission to manage this Instagram account"
      );
      (error as any).statusCode = 403;
      throw error;
    }

    const [ownerUser, existingRuleCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { planTier: true } }),
      prisma.automationRule.count({ where: { instagramAccountId: input.instagramAccountId } }),
    ]);
    const maxRulesPerAccount = ownerUser?.planTier === "PRO" ? 100 : 25;
    if (existingRuleCount >= maxRulesPerAccount) {
      const limitErr = new Error(
        `Rule limit reached: ${ownerUser?.planTier || "STARTER"} plan allows up to ${maxRulesPerAccount} automation rules per Instagram account`
      );
      (limitErr as any).statusCode = 403;
      throw limitErr;
    }

    await this.assertCtaUrlNotBlocked(input.dmCtaUrl);

    const created = await prisma.automationRule.create({
      data: {
        userId,
        instagramAccountId: input.instagramAccountId,
        name: input.name,
        targetType: input.targetType,
        targetPostIds: input.targetPostIds,
        matchType: input.matchType,
        keywords: input.keywords,
        excludeKeywords: input.excludeKeywords,
        caseSensitive: input.caseSensitive,
        priority: input.priority,
        userCooldownMinutes: input.userCooldownMinutes,
        dmMessageTemplate: input.dmMessageTemplate,
        dmCtaLabel: input.dmCtaLabel ?? null,
        dmCtaUrl: input.dmCtaUrl ?? null,
        publicReplyTemplate: input.publicReplyTemplate,
        isActive: input.isActive,
      },
    });

    return {
      rule: created,
      engineRule: mapPrismaRuleToEngineRule(created),
    };
  }

  /**
   * Lists all automation rules belonging to the authenticated user, with optional filters.
   */
  async listAutomations(
    userId: string,
    filters?: { instagramAccountId?: string; isActive?: boolean }
  ) {
    const whereClause: any = { userId };

    if (filters?.instagramAccountId) {
      whereClause.instagramAccountId = filters.instagramAccountId;
    }
    if (filters?.isActive !== undefined) {
      whereClause.isActive = filters.isActive;
    }

    const rules = await prisma.automationRule.findMany({
      where: whereClause,
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      include: {
        instagramAccount: {
          select: {
            id: true,
            username: true,
            instagramId: true,
          },
        },
      },
    });

    return rules.map((r) => ({
      ...r,
      engineRule: mapPrismaRuleToEngineRule(r),
    }));
  }

  /**
   * Retrieves a specific automation rule belonging to the authenticated user.
   */
  async getAutomation(userId: string, ruleId: string) {
    const rule = await prisma.automationRule.findFirst({
      where: {
        id: ruleId,
        userId,
      },
      include: {
        instagramAccount: {
          select: {
            id: true,
            username: true,
            instagramId: true,
          },
        },
      },
    });

    if (!rule) {
      return null;
    }

    return {
      ...rule,
      engineRule: mapPrismaRuleToEngineRule(rule),
    };
  }

  /**
   * Updates an existing automation rule belonging to the authenticated user.
   */
  async updateAutomation(
    userId: string,
    ruleId: string,
    input: UpdateAutomationInput
  ) {
    // 1. Verify existence and ownership of rule
    const existing = await prisma.automationRule.findFirst({
      where: {
        id: ruleId,
        userId,
      },
    });

    if (!existing) {
      return null;
    }

    // 2. If changing Instagram account, verify ownership of the new account
    if (
      input.instagramAccountId &&
      input.instagramAccountId !== existing.instagramAccountId
    ) {
      const isOwner = await this.verifyInstagramAccountOwnership(
        userId,
        input.instagramAccountId
      );
      if (!isOwner) {
        const error = new Error(
          "Forbidden: You do not have permission to use this Instagram account"
        );
        (error as any).statusCode = 403;
        throw error;
      }
    }

    const nextCtaLabel =
      input.dmCtaLabel !== undefined ? input.dmCtaLabel : existing.dmCtaLabel;
    const nextCtaUrl =
      input.dmCtaUrl !== undefined ? input.dmCtaUrl : existing.dmCtaUrl;
    if (Boolean(nextCtaLabel) !== Boolean(nextCtaUrl)) {
      const error = new Error(
        "Provide both CTA button label and destination URL together"
      );
      (error as any).statusCode = 400;
      throw error;
    }

    const nextTargetType = input.targetType ?? existing.targetType;
    const nextTargetPostIds = input.targetPostIds ?? existing.targetPostIds;
    if (nextTargetType === "SPECIFIC_POSTS" && nextTargetPostIds.length === 0) {
      const error = new Error(
        "targetPostIds must contain at least one post ID when targetType is SPECIFIC_POSTS"
      );
      (error as any).statusCode = 400;
      throw error;
    }

    const nextMatchType = input.matchType ?? existing.matchType;
    const nextKeywords = input.keywords ?? existing.keywords;
    if (nextMatchType !== "ANY_COMMENT" && nextKeywords.length === 0) {
      const error = new Error(
        "At least one keyword is required unless matchType is ANY_COMMENT"
      );
      (error as any).statusCode = 400;
      throw error;
    }

    if (input.dmCtaUrl) {
      await this.assertCtaUrlNotBlocked(input.dmCtaUrl);
    }

    // 3. Update record
    const updated = await prisma.automationRule.update({
      where: { id: ruleId },
      data: input,
    });

    return {
      rule: updated,
      engineRule: mapPrismaRuleToEngineRule(updated),
    };
  }

  /**
   * Deletes an automation rule belonging to the authenticated user.
   */
  async deleteAutomation(userId: string, ruleId: string): Promise<boolean> {
    const existing = await prisma.automationRule.findFirst({
      where: {
        id: ruleId,
        userId,
      },
      select: { id: true },
    });

    if (!existing) {
      return false;
    }

    await prisma.automationRule.delete({
      where: { id: ruleId },
    });

    return true;
  }

  /**
   * Activates or pauses an automation rule belonging to the authenticated user.
   */
  async updateAutomationStatus(
    userId: string,
    ruleId: string,
    isActive: boolean
  ) {
    const existing = await prisma.automationRule.findFirst({
      where: {
        id: ruleId,
        userId,
      },
      select: { id: true },
    });

    if (!existing) {
      return null;
    }

    const updated = await prisma.automationRule.update({
      where: { id: ruleId },
      data: { isActive },
    });

    return {
      rule: updated,
      engineRule: mapPrismaRuleToEngineRule(updated),
    };
  }

  /**
   * Simulates a sample Instagram comment against the user's rules for an account
   * without persisting execution locks or sending any Meta API request.
   */
  async simulateAutomation(userId: string, input: SimulateAutomationInput) {
    const isOwner = await this.verifyInstagramAccountOwnership(
      userId,
      input.instagramAccountId
    );

    if (!isOwner) {
      const error = new Error(
        "Forbidden: You do not have permission to test automations for this Instagram account"
      );
      (error as any).statusCode = 403;
      throw error;
    }

    const dbRules = await prisma.automationRule.findMany({
      where: {
        userId,
        instagramAccountId: input.instagramAccountId,
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    const engineRules = dbRules.map(mapPrismaRuleToEngineRule);
    const cleanUsername = input.commenterUsername?.trim().replace(/^@+/, "") || undefined;

    const simulationResult = await processCommentAutomation(
      {
        commentId: `sim_comment_${Date.now()}`,
        mediaId: input.mediaId?.trim() || "sim_media_default",
        instagramAccountId: input.instagramAccountId,
        commenterId: `sim_user_${cleanUsername || "guest"}`,
        commenterUsername: cleanUsername,
        text: input.commentText,
      },
      engineRules,
      {
        fallbackAccountId: input.instagramAccountId,
        autoRecordExecution: false,
      }
    );

    const renderedDm = simulationResult.selectedRule
      ? renderAutomationTemplate(
          simulationResult.selectedRule.action.dmMessageTemplate,
          { username: cleanUsername }
        )
      : null;

    const renderedPublicReply = simulationResult.selectedRule?.action.publicReplyTemplate
      ? renderAutomationTemplate(
          simulationResult.selectedRule.action.publicReplyTemplate,
          { username: cleanUsername }
        )
      : null;

    const ctaButton =
      simulationResult.selectedRule?.action.dmCtaLabel &&
      simulationResult.selectedRule?.action.dmCtaUrl
        ? {
            label: simulationResult.selectedRule.action.dmCtaLabel,
            url: simulationResult.selectedRule.action.dmCtaUrl,
          }
        : null;

    return {
      executionStatus: simulationResult.executionStatus,
      skipReason: simulationResult.skipReason ?? null,
      matchedKeyword: simulationResult.matchedKeyword ?? null,
      selectedRule: simulationResult.selectedRule
        ? {
            id: simulationResult.selectedRule.id,
            name: simulationResult.selectedRule.name,
            matchType: simulationResult.selectedRule.trigger.matchType,
            renderedDm,
            renderedPublicReply,
            ctaButton,
          }
        : null,
      evaluatedRules: simulationResult.evaluatedRules.map((ev) => ({
        ruleId: ev.rule.id,
        name: ev.rule.name,
        isActive: ev.rule.isActive,
        priority: ev.rule.priority ?? 0,
        status: ev.status,
        matchedKeyword: ev.matchedKeyword ?? null,
        excludedKeyword: ev.excludedKeyword ?? null,
        reason: ev.reason ?? null,
      })),
    };
  }
}

export const automationService = new AutomationService();
