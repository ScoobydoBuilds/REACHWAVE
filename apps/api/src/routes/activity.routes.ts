import { Router } from "express";
import { activityController } from "../controllers/activity.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";

const router = Router();

// Enforce Clerk authentication for all activity endpoints
router.use(requireUser);

// GET /api/activity — List execution logs & summary counts for the authenticated user
router.get("/", activityController.list.bind(activityController));

export default router;
