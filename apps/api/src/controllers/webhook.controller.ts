import type { Request, Response } from "express";
import { safeErrorDetails, logServerError } from "../lib/http-error.js";
import { verifyWebhookSignature } from "../middleware/webhook.middleware.js";
import { WebhookService } from "../services/webhook.service.js";

export async function handleClerkWebhook(req: Request, res: Response) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  if (!signingSecret) {
    console.error("Missing CLERK_WEBHOOK_SIGNING_SECRET in environment variables.");
    return res.status(500).json({
      success: false,
      message: "Server webhook configuration error: missing signing secret",
    });
  }

  const rawBody = req.body;
  if (!rawBody || (typeof rawBody !== "string" && !Buffer.isBuffer(rawBody))) {
    return res.status(400).json({
      success: false,
      message: "Webhook payload must be provided as raw body for verification",
    });
  }

  let event;
  try {
    event = verifyWebhookSignature(rawBody, req.headers, signingSecret);
  } catch (err: any) {
    logServerError("ClerkWebhookVerify", err);
    return res.status(400).json({
      success: false,
      message: "Webhook verification failed",
      ...(process.env.NODE_ENV !== "production" && err?.message
        ? { error: err.message }
        : {}),
    });
  }

  const { type, data } = event;

  try {
    switch (type) {
      case "user.created":
        await WebhookService.handleUserCreated(data);
        break;

      case "user.updated":
        await WebhookService.handleUserUpdated(data);
        break;

      case "user.deleted":
        await WebhookService.handleUserDeleted(data);
        break;

      default:
        break;
    }

    return res.status(200).json({
      success: true,
      message: `Event ${type} processed successfully`,
    });
  } catch (err: any) {
    logServerError(`ClerkWebhook:${type}`, err);
    return res.status(500).json({
      success: false,
      message: "Error processing webhook event",
      ...safeErrorDetails(err),
      ...(process.env.NODE_ENV !== "production" && err?.message
        ? { error: err.message }
        : {}),
    });
  }
}
