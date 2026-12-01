import { Router } from "express";
import { instagramController } from "../controllers/instagram.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";

const router = Router();

// 1. GET /api/instagram/connect — Generate Business Login for Instagram OAuth URL
router.get("/connect", requireUser, instagramController.getConnectUrl.bind(instagramController));

// 2. GET /api/instagram/authorize — Direct browser redirect to Instagram OAuth dialog
router.get("/authorize", requireUser, instagramController.authorizeRedirect.bind(instagramController));

// 3. GET /api/instagram/callback — Handle Instagram OAuth redirection (validates cryptographic state)
router.get("/callback", instagramController.handleCallback.bind(instagramController));

// 4. GET /api/instagram/accounts — List authenticated user's connected Instagram accounts
router.get("/accounts", requireUser, instagramController.listAccounts.bind(instagramController));

// 5. POST /api/instagram/accounts/:id/refresh — Refresh long-lived Instagram access token
router.post("/accounts/:id/refresh", requireUser, instagramController.refreshToken.bind(instagramController));

// 6. DELETE /api/instagram/accounts/:id — Disconnect an Instagram account
router.delete("/accounts/:id", requireUser, instagramController.disconnectAccount.bind(instagramController));

// 7. POST /api/instagram/accounts/:id/reconnect — Generate reconnection URL
router.post("/accounts/:id/reconnect", requireUser, instagramController.reconnectAccount.bind(instagramController));

// 8. POST /api/instagram/accounts/:id/subscribe-webhooks — Retry account-level webhook subscription
router.post("/accounts/:id/subscribe-webhooks", requireUser, instagramController.retryWebhookSubscription.bind(instagramController));

// 9. GET /api/instagram/accounts/:id/media — List recent Instagram posts & reels for visual post selection
router.get("/accounts/:id/media", requireUser, instagramController.listAccountMedia.bind(instagramController));

export default router;
