import { Router } from "express";
import { handleClerkWebhook } from "../controllers/webhook.controller.js";
import {
  handleInstagramVerification,
  handleInstagramWebhook,
} from "../controllers/instagram-webhook.controller.js";
import { handleRazorpayWebhook } from "../controllers/payment.controller.js";

const router = Router();

// 1. Clerk webhook receiver (POST /api/webhooks)
router.post("/", handleClerkWebhook);

// 2. Meta Instagram webhook subscription verification (GET /api/webhooks/instagram)
router.get("/instagram", handleInstagramVerification);

// 3. Meta Instagram webhook event receiver (POST /api/webhooks/instagram)
router.post("/instagram", handleInstagramWebhook);

// 4. Razorpay async payment webhook receiver (POST /api/webhooks/razorpay)
router.post("/razorpay", handleRazorpayWebhook);

export default router;
