import { Router } from "express";
import { automationController } from "../controllers/automation.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  validateBody,
  createAutomationSchema,
  updateAutomationSchema,
  updateStatusSchema,
  simulateAutomationSchema,
} from "../schemas/automation.schema.js";

const router = Router();

// Enforce Clerk authentication for all automation endpoints
router.use(requireUser);

// 0. POST /api/automations/simulate — Dry-run sample comment matching & DM preview
router.post(
  "/simulate",
  validateBody(simulateAutomationSchema),
  automationController.simulate.bind(automationController)
);

// 1. POST /api/automations — Create an automation rule
router.post(
  "/",
  validateBody(createAutomationSchema),
  automationController.create.bind(automationController)
);

// 2. GET /api/automations — List authenticated user's automation rules
router.get("/", automationController.list.bind(automationController));

// 3. GET /api/automations/:id — Get a specific rule
router.get("/:id", automationController.getOne.bind(automationController));

// 4. PATCH /api/automations/:id — Update a rule
router.patch(
  "/:id",
  validateBody(updateAutomationSchema),
  automationController.update.bind(automationController)
);

// 5. DELETE /api/automations/:id — Delete a rule
router.delete("/:id", automationController.delete.bind(automationController));

// 6. PATCH /api/automations/:id/status — Activate or pause a rule
router.patch(
  "/:id/status",
  validateBody(updateStatusSchema),
  automationController.updateStatus.bind(automationController)
);

export default router;
