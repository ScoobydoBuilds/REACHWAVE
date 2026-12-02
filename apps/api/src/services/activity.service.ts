import type { ExecutionStatus, Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

export interface ActivityQueryInput {
  status?: ExecutionStatus;
  instagramAccountId?: string;
  automationRuleId?: string;
  limit?: number;
  offset?: number;
}

export interface ActivitySummary {
  totalProcessed: number;
  dmsSent: number;
  failed: number;
  skipped: number;
  eligible: number;
}

export interface RuleActivityStats {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
}

export class ActivityService {
  /**
   * Lists execution logs belonging to the authenticated user along with
   * tenant-isolated summary totals and per-rule breakdowns.
   */
  async listActivity(userId: string, query: ActivityQueryInput = {}) {
    const limit = Math.min(Math.max(query.limit ?? 50, 1), 100);
    const offset = Math.max(query.offset ?? 0, 0);

    const ruleScope: Prisma.AutomationRuleWhereInput = {
      userId,
      ...(query.instagramAccountId ? { instagramAccountId: query.instagramAccountId } : {}),
    };

    const summaryWhere: Prisma.AutomationExecutionWhereInput = {
      automationRule: ruleScope,
    };

    const listWhere: Prisma.AutomationExecutionWhereInput = {
      automationRule: ruleScope,
      ...(query.automationRuleId ? { automationRuleId: query.automationRuleId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total, statusGroups, ruleGroups] = await Promise.all([
      prisma.automationExecution.findMany({
        where: listWhere,
        orderBy: { executedAt: "desc" },
        take: limit,
        skip: offset,
        select: {
          id: true,
          automationRuleId: true,
          instagramAccountId: true,
          commentId: true,
          commenterId: true,
          commenterUsername: true,
          status: true,
          skipReason: true,
          messageId: true,
          executedAt: true,
          automationRule: {
            select: {
              id: true,
              name: true,
              matchType: true,
              keywords: true,
              targetType: true,
              instagramAccountId: true,
              instagramAccount: {
                select: {
                  id: true,
                  username: true,
                  instagramId: true,
                },
              },
            },
          },
        },
      }),
      prisma.automationExecution.count({ where: listWhere }),
      prisma.automationExecution.groupBy({
        by: ["status"],
        where: summaryWhere,
        _count: { _all: true },
      }),
      prisma.automationExecution.groupBy({
        by: ["automationRuleId", "status"],
        where: summaryWhere,
        _count: { _all: true },
      }),
    ]);

    const summary: ActivitySummary = {
      totalProcessed: 0,
      dmsSent: 0,
      failed: 0,
      skipped: 0,
      eligible: 0,
    };

    for (const group of statusGroups) {
      const count = group._count._all;
      summary.totalProcessed += count;
      if (group.status === "SUCCESS") summary.dmsSent += count;
      else if (group.status === "FAILED") summary.failed += count;
      else if (group.status === "SKIPPED") summary.skipped += count;
      else if (group.status === "ELIGIBLE") summary.eligible += count;
    }

    const byRule: Record<string, RuleActivityStats> = {};
    for (const group of ruleGroups) {
      const ruleId = group.automationRuleId;
      const count = group._count._all;
      if (!byRule[ruleId]) {
        byRule[ruleId] = { total: 0, sent: 0, failed: 0, skipped: 0 };
      }
      byRule[ruleId].total += count;
      if (group.status === "SUCCESS") byRule[ruleId].sent += count;
      else if (group.status === "FAILED") byRule[ruleId].failed += count;
      else if (group.status === "SKIPPED") byRule[ruleId].skipped += count;
    }

    return {
      items,
      total,
      summary,
      byRule,
    };
  }
}

export const activityService = new ActivityService();
