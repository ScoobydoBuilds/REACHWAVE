import { prisma } from "../lib/prisma.js";
import { mapPrismaRuleToEngineRule } from "../engine/rule-mapper.js";
import type {
  CreateAutomationInput,
  UpdateAutomationInput,
} from "../schemas/automation.schema.js";

export class AutomationService {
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
}

export const automationService = new AutomationService();
