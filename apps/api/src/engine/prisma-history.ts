import type { PrismaClient } from "../generated/prisma/client.js";
import type { ExecutionRecord, IExecutionHistoryStore } from "./types.js";

/**
 * Prisma-backed persistent implementation of IExecutionHistoryStore.
 * Guarantees persistence of comment history, duplicate checks, and user cooldowns
 * across server restarts and concurrent worker execution.
 */
export class PrismaExecutionHistoryStore implements IExecutionHistoryStore {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Checks if a comment has already been executed for a specific rule.
   * Utilizes the database unique index on (automationRuleId, commentId).
   */
  async hasExecutedComment(commentId: string, ruleId: string): Promise<boolean> {
    const existing = await this.prisma.automationExecution.findUnique({
      where: {
        automationRuleId_commentId: {
          automationRuleId: ruleId,
          commentId,
        },
      },
      select: {
        id: true,
      },
    });

    return existing !== null;
  }

  /**
   * Retrieves the most recent execution timestamp for a given commenter and rule.
   * Leverages the composite index on (automationRuleId, commenterId, executedAt).
   */
  async getLastExecutionTime(
    commenterId: string,
    ruleId: string
  ): Promise<Date | null> {
    const record = await this.prisma.automationExecution.findFirst({
      where: {
        automationRuleId: ruleId,
        commenterId,
      },
      orderBy: {
        executedAt: "desc",
      },
      select: {
        executedAt: true,
      },
    });

    return record?.executedAt ?? null;
  }

  /**
   * Persists an execution record into PostgreSQL.
   * Uses upsert to safely handle concurrent execution attempts, enforcing
   * database-level idempotency on (automationRuleId, commentId).
   */
  async recordExecution(record: ExecutionRecord): Promise<void> {
    await this.prisma.automationExecution.upsert({
      where: {
        automationRuleId_commentId: {
          automationRuleId: record.ruleId,
          commentId: record.commentId,
        },
      },
      create: {
        automationRuleId: record.ruleId,
        commentId: record.commentId,
        commenterId: record.commenterId,
        executedAt: record.executedAt,
      },
      update: {
        // Idempotent: record already exists, retain original execution
      },
    });
  }
}
