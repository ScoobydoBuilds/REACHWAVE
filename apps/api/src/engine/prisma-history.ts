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
   * Checks if a comment has already been executed or reserved.
   * Checks both the atomic CommentReplyLock and successful AutomationExecution records.
   * If a prior attempt had a definite failure (lock released and status FAILED), returns false so it can be retried.
   */
  async hasExecutedComment(commentId: string, _ruleId?: string): Promise<boolean> {
    const [locked, executed] = await Promise.all([
      this.prisma.commentReplyLock.findUnique({
        where: { commentId },
        select: { commentId: true },
      }),
      this.prisma.automationExecution.findFirst({
        where: {
          commentId,
          status: "SUCCESS",
        },
        select: { id: true },
      }),
    ]);

    return locked !== null || executed !== null;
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
        status: "SUCCESS",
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
   * Atomically acquires a CommentReplyLock to prevent duplicate private replies from concurrent webhooks or multiple rules.
   */
  async recordExecution(record: ExecutionRecord): Promise<void> {
    // 1. Acquire atomic CommentReplyLock (primary key on commentId)
    try {
      await this.prisma.commentReplyLock.create({
        data: {
          commentId: record.commentId,
          ruleId: record.ruleId,
        },
      });
    } catch (lockErr: any) {
      if (lockErr.code === "P2002") {
        // Comment is already locked/executed by another rule or concurrent webhook delivery
        console.log(
          `[Prisma History] Atomic CommentReplyLock collision for comment ${record.commentId}. Duplicate prevented.`
        );
        const err = new Error("DUPLICATE_COMMENT");
        (err as any).code = "DUPLICATE_COMMENT";
        throw err;
      }
      throw lockErr;
    }

    // 2. Persist execution record for rule audit history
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
        commenterUsername: record.commenterUsername ?? null,
        executedAt: record.executedAt,
        status: "ELIGIBLE",
      },
      update: {
        status: "ELIGIBLE",
        executedAt: record.executedAt,
        skipReason: null,
        ...(record.commenterUsername
          ? { commenterUsername: record.commenterUsername }
          : {}),
      },
    });
  }
}
