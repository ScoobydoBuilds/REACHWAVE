import type { Request, Response } from "express";
import { sendServerError } from "../lib/http-error.js";
import { automationService } from "../services/automation.service.js";

export class AutomationController {
  /**
   * POST /api/automations
   * Creates a new automation rule for the authenticated user.
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const result = await automationService.createAutomation(user.id, req.body);
      res.status(201).json({
        success: true,
        data: result.rule,
        engineRule: result.engineRule,
      });
    } catch (error: any) {
      if (error.statusCode === 400) {
        res.status(400).json({ success: false, error: error.message });
        return;
      }
      if (error.statusCode === 403) {
        res.status(403).json({ success: false, error: error.message });
        return;
      }
      sendServerError(res, "AutomationCreate", "Failed to create automation rule", error);
    }
  }

  /**
   * GET /api/automations
   * Lists all automation rules for the authenticated user.
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { instagramAccountId, isActive } = req.query;
      const filters: { instagramAccountId?: string; isActive?: boolean } = {};

      if (typeof instagramAccountId === "string" && instagramAccountId.trim()) {
        filters.instagramAccountId = instagramAccountId.trim();
      }
      if (isActive !== undefined) {
        filters.isActive = isActive === "true";
      }

      const rules = await automationService.listAutomations(user.id, filters);
      res.status(200).json({
        success: true,
        count: rules.length,
        data: rules,
      });
    } catch (error) {
      sendServerError(res, "AutomationList", "Failed to retrieve automation rules", error);
    }
  }

  /**
   * GET /api/automations/:id
   * Retrieves a specific automation rule belonging to the authenticated user.
   */
  async getOne(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing rule ID" });
        return;
      }

      const rule = await automationService.getAutomation(user.id, id);
      if (!rule) {
        res.status(404).json({
          success: false,
          error: "Automation rule not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: rule,
      });
    } catch (error) {
      sendServerError(res, "AutomationGetOne", "Failed to retrieve automation rule", error);
    }
  }

  /**
   * PATCH /api/automations/:id
   * Updates an existing automation rule.
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing rule ID" });
        return;
      }

      const result = await automationService.updateAutomation(
        user.id,
        id,
        req.body
      );

      if (!result) {
        res.status(404).json({
          success: false,
          error: "Automation rule not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: result.rule,
        engineRule: result.engineRule,
      });
    } catch (error: any) {
      if (error.statusCode === 400) {
        res.status(400).json({ success: false, error: error.message });
        return;
      }
      if (error.statusCode === 403) {
        res.status(403).json({ success: false, error: error.message });
        return;
      }
      sendServerError(res, "AutomationUpdate", "Failed to update automation rule", error);
    }
  }

  /**
   * DELETE /api/automations/:id
   * Deletes an automation rule.
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing rule ID" });
        return;
      }

      const deleted = await automationService.deleteAutomation(user.id, id);
      if (!deleted) {
        res.status(404).json({
          success: false,
          error: "Automation rule not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Automation rule deleted successfully",
      });
    } catch (error) {
      sendServerError(res, "AutomationDelete", "Failed to delete automation rule", error);
    }
  }

  /**
   * PATCH /api/automations/:id/status
   * Activates or pauses an automation rule.
   */
  async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing rule ID" });
        return;
      }

      const { isActive } = req.body;
      const result = await automationService.updateAutomationStatus(
        user.id,
        id,
        isActive
      );

      if (!result) {
        res.status(404).json({
          success: false,
          error: "Automation rule not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: result.rule,
        engineRule: result.engineRule,
      });
    } catch (error) {
      sendServerError(res, "AutomationStatus", "Failed to update automation status", error);
    }
  }

  /**
   * POST /api/automations/simulate
   * Simulates comment matching and DM template rendering without sending any real DM.
   */
  async simulate(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const result = await automationService.simulateAutomation(user.id, req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      if (error.statusCode === 400) {
        res.status(400).json({ success: false, error: error.message });
        return;
      }
      if (error.statusCode === 403) {
        res.status(403).json({ success: false, error: error.message });
        return;
      }
      sendServerError(res, "AutomationSimulate", "Failed to simulate automation rules", error);
    }
  }
}

export const automationController = new AutomationController();
