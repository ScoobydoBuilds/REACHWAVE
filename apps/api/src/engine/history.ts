import type {
  ExecutionRecord,
  IExecutionHistoryStore,
} from "./types.js";

/**
 * In-memory implementation of IExecutionHistoryStore.
 * Used for unit testing, development, and modular isolation.
 */
export class InMemoryExecutionHistoryStore implements IExecutionHistoryStore {
  // Key: `${commentId}:${ruleId}` -> ExecutionRecord
  private commentExecutions: Map<string, ExecutionRecord> = new Map();

  // Key: `${commenterId}:${ruleId}` -> Date of last execution
  private userLastExecutions: Map<string, Date> = new Map();

  private getCommentKey(commentId: string, ruleId: string): string {
    return `${commentId}:${ruleId}`;
  }

  private getUserKey(commenterId: string, ruleId: string): string {
    return `${commenterId}:${ruleId}`;
  }

  public hasExecutedComment(commentId: string, ruleId: string): boolean {
    return this.commentExecutions.has(this.getCommentKey(commentId, ruleId));
  }

  public getLastExecutionTime(commenterId: string, ruleId: string): Date | null {
    return this.userLastExecutions.get(this.getUserKey(commenterId, ruleId)) ?? null;
  }

  public recordExecution(record: ExecutionRecord): void {
    const commentKey = this.getCommentKey(record.commentId, record.ruleId);
    const userKey = this.getUserKey(record.commenterId, record.ruleId);

    this.commentExecutions.set(commentKey, record);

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
