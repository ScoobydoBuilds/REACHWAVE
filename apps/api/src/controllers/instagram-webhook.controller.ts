import type { Request, Response } from "express";
import {
  instagramWebhookService,
  verifyMetaSignature,
} from "../services/instagram-webhook.service.js";

/**
 * GET /api/webhooks/instagram
 * Handles Meta's webhook subscription verification handshake.
 */
export async function handleInstagramVerification(
  req: Request,
  res: Response
): Promise<void> {
  const mode = req.query["hub.mode"] as string | undefined;
  const token = req.query["hub.verify_token"] as string | undefined;
  const challenge = req.query["hub.challenge"] as string | undefined;

  const result = instagramWebhookService.verifySubscriptionChallenge(
    mode,
    token,
    challenge
  );

  if (result.isValid && result.challenge !== undefined) {
    // Meta requires the raw challenge string to be returned as plain text with HTTP 200
    res.status(200).type("text/plain").send(result.challenge);
    return;
  }

  res.status(403).send("Forbidden");
}

/**
 * POST /api/webhooks/instagram
 * Ingests incoming Instagram platform event webhooks (comments).
 */
export async function handleInstagramWebhook(
  req: Request,
  res: Response
): Promise<void> {
  const appSecret = process.env.META_APP_SECRET;

  if (!appSecret) {
    console.error("[Instagram Webhook] Missing META_APP_SECRET in environment variables.");
    res.status(500).json({
      success: false,
      error: "Server configuration error: missing META_APP_SECRET",
    });
    return;
  }

  const rawBody = req.body;
  if (!rawBody || (typeof rawBody !== "string" && !Buffer.isBuffer(rawBody))) {
    res.status(400).json({
      success: false,
      error: "Missing or invalid raw request body",
    });
    return;
  }

  const signature = req.headers["x-hub-signature-256"] as string | undefined;

  if (!signature) {
    res.status(401).json({
      success: false,
      error: "Missing X-Hub-Signature-256 header",
    });
    return;
  }

  const isValidSignature = verifyMetaSignature(rawBody, signature, appSecret);

  if (!isValidSignature) {
    res.status(403).json({
      success: false,
      error: "Invalid X-Hub-Signature-256 signature",
    });
    return;
  }

  let payload: any;
  try {
    const bodyString = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
    payload = JSON.parse(bodyString);
  } catch {
    res.status(400).json({
      success: false,
      error: "Malformed JSON payload",
    });
    return;
  }

  if (process.env.NODE_ENV !== "test") {
    // Acknowledge delivery to Meta immediately so slow downstream API calls never cause webhook timeouts
    res.status(200).json({
      success: true,
      received: true,
    });

    void instagramWebhookService.processWebhookPayload(payload).catch((error) => {
      console.error(
        "[Instagram Webhook] Async error processing event:",
        error instanceof Error ? error.message : "Unknown error"
      );
    });
    return;
  }

  try {
    const result = await instagramWebhookService.processWebhookPayload(payload);

    // Prompt acknowledgment with HTTP 200
    res.status(200).json({
      success: true,
      processed: result.processedComments,
      results: result.results,
    });
  } catch (error) {
    console.error(
      "[Instagram Webhook] Unexpected error processing event:",
      error instanceof Error ? error.message : "Unknown error"
    );
    // Return 200 to acknowledge delivery to Meta and prevent indefinite delivery retries
    res.status(200).json({
      success: false,
      error: "Error processing webhook payload",
    });
  }
}
