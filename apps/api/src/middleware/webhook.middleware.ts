import { Webhook } from "svix";
import type { IncomingHttpHeaders } from "node:http";

export interface VerifiedWebhookEvent<T = any> {
  data: T;
  object: "event";
  type: string;
}

/**
 * Verifies the Clerk webhook signature using the official Svix library.
 * Validates cryptographic signature, timestamp freshness, and required Svix headers.
 * Returns the parsed event payload.
 */
export function verifyWebhookSignature(
  rawBody: string | Buffer,
  headers: IncomingHttpHeaders,
  signingSecret: string
): VerifiedWebhookEvent {
  const svixId = headers["svix-id"];
  const svixTimestamp = headers["svix-timestamp"];
  const svixSignature = headers["svix-signature"];

  if (!svixId || !svixTimestamp || !svixSignature) {
    throw new Error(
      "Missing required Svix headers: svix-id, svix-timestamp, svix-signature"
    );
  }

  const headerPayload = {
    "svix-id": Array.isArray(svixId) ? svixId[0] : svixId,
    "svix-timestamp": Array.isArray(svixTimestamp) ? svixTimestamp[0] : svixTimestamp,
    "svix-signature": Array.isArray(svixSignature) ? svixSignature[0] : svixSignature,
  };

  const wh = new Webhook(signingSecret);
  const bodyString = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");

  // wh.verify throws WebhookVerificationError on failure
  wh.verify(bodyString, headerPayload);

  return JSON.parse(bodyString) as VerifiedWebhookEvent;
}
