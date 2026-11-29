import type {
  ExecutionRecord,
  IExecutionHistoryStore,
} from "./types.js";

/**
 * In-memory implementation of IExecutionHistoryStore.
 * Used for unit testing, development, and modular isolation.
 */
export class InMemoryExecutionHistoryStore implements IExecutionHistoryStore {
  // Key: commentId -> ExecutionRecord (ensures global uniqueness per comment ID)
  private commentExecutions: Map<string, ExecutionRecord> = new Map();

  // Key: `${commenterId}:${ruleId}` -> Date of last execution
  private userLastExecutions: Map<string, Date> = new Map();

  private getUserKey(commenterId: string, ruleId: string): string {
    return `${commenterId}:${ruleId}`;
  }

  public hasExecutedComment(commentId: string, _ruleId?: string): boolean {
    return this.commentExecutions.has(commentId);
  }

  public getLastExecutionTime(commenterId: string, ruleId: string): Date | null {
    return this.userLastExecutions.get(this.getUserKey(commenterId, ruleId)) ?? null;
  }

  public recordExecution(record: ExecutionRecord): void {
    const userKey = this.getUserKey(record.commenterId, record.ruleId);

    // Atomic comment reservation: prevent duplicate execution for this comment
    this.commentExecutions.set(record.commentId, record);

    const existingTime = this.userLastExecutions.get(userKey);
    if (!existingTime || record.executedAt > existingTime) {
      this.userLastExecutions.set(userKey, record.executedAt);
    }
  }

  public clear(): void {
    this.commentExecutions.clear();
    this.userLastExecutions.clear();
  }
}
