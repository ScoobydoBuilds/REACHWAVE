import type { Request, Response } from "express";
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

  // Ensure raw body is provided for cryptographic verification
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
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).json({
      success: false,
      message: "Webhook verification failed",
      error: err.message,
    });
  }

  const { type, data } = event;

  try {
    switch (type) {
      case "user.created":
        await WebhookService.handleUserCreated(data);
        console.log(`[Webhook] user.created successfully processed for clerkId: ${data.id}`);
        break;

      case "user.updated":
        await WebhookService.handleUserUpdated(data);
        console.log(`[Webhook] user.updated successfully processed for clerkId: ${data.id}`);
        break;

      case "user.deleted":
        await WebhookService.handleUserDeleted(data);
        console.log(`[Webhook] user.deleted successfully processed for clerkId: ${data.id}`);
        break;

      default:
        console.log(`[Webhook] Received unhandled event type: ${type}`);
        break;
    }

    return res.status(200).json({
      success: true,
      message: `Event ${type} processed successfully`,
    });
  } catch (err: any) {
    console.error(`[Webhook] Error processing event ${type}:`, err);
    return res.status(500).json({
      success: false,
      message: "Error processing webhook event",
      error: err.message,
    });
  }
}
