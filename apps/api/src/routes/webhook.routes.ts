import { Router } from "express";
import { handleClerkWebhook } from "../controllers/webhook.controller.js";

const router = Router();

// Endpoint for Clerk webhooks
router.post("/", handleClerkWebhook);

export default router;
