import type { Request, Response } from "express";
import type { ExecutionStatus } from "../generated/prisma/client.js";
import { activityService } from "../services/activity.service.js";

const VALID_STATUSES = new Set<ExecutionStatus>([
  "ELIGIBLE",
  "SKIPPED",
  "SUCCESS",
  "FAILED",
]);

export class ActivityController {
  /**
   * GET /api/activity
   * Lists execution logs and aggregate metrics for the authenticated user.
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { status, instagramAccountId, automationRuleId, limit, offset } = req.query;

      let parsedStatus: ExecutionStatus | undefined;
      if (typeof status === "string" && status.trim()) {
        const normalized = status.trim().toUpperCase() as ExecutionStatus;
        if (!VALID_STATUSES.has(normalized)) {
          res.status(400).json({
            success: false,
            error: "Invalid status filter. Expected ELIGIBLE, SKIPPED, SUCCESS, or FAILED.",
          });
          return;
        }
        parsedStatus = normalized;
      }

      const parsedLimit =
        typeof limit === "string" && limit.trim() ? Number.parseInt(limit, 10) : undefined;
      if (parsedLimit !== undefined && Number.isNaN(parsedLimit)) {
        res.status(400).json({ success: false, error: "Invalid limit parameter" });
        return;
      }

      const parsedOffset =
        typeof offset === "string" && offset.trim() ? Number.parseInt(offset, 10) : undefined;
      if (parsedOffset !== undefined && Number.isNaN(parsedOffset)) {
        res.status(400).json({ success: false, error: "Invalid offset parameter" });
        return;
      }

      const result = await activityService.listActivity(user.id, {
        status: parsedStatus,
        instagramAccountId:
          typeof instagramAccountId === "string" && instagramAccountId.trim()
            ? instagramAccountId.trim()
            : undefined,
        automationRuleId:
          typeof automationRuleId === "string" && automationRuleId.trim()
            ? automationRuleId.trim()
            : undefined,
        limit: parsedLimit,
        offset: parsedOffset,
      });

      res.status(200).json({
        success: true,
        count: result.items.length,
        total: result.total,
        summary: result.summary,
        byRule: result.byRule,
        data: result.items,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to retrieve automation activity logs",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }
}

export const activityController = new ActivityController();
