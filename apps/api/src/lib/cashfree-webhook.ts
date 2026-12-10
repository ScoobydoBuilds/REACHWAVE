import crypto from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";

export interface CashfreeVerifyOptions {
  /** Maximum allowed age of x-webhook-timestamp in milliseconds (default: 5 minutes). */
  maxAgeMs?: number;
  nowMs?: number;
}

/**
 * Verifies a Cashfree Payment Gateway webhook signature in constant time.
 * Cashfree signs `timestamp + rawBody` using HMAC-SHA256 with `CASHFREE_WEBHOOK_SECRET`,
 * encoded as base64 in the `x-webhook-signature` header.
 *
 * Strictly fail-closed: returns false if secret, signature, or timestamp is missing,
 * malformed, expired, or does not match.
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string | Buffer,
  headers: IncomingHttpHeaders,
  webhookSecret: string | undefined = process.env.CASHFREE_WEBHOOK_SECRET,
  options: CashfreeVerifyOptions = {}
): boolean {
  if (!webhookSecret || !webhookSecret.trim()) {
    return false;
  }

  const rawSig = headers["x-webhook-signature"];
  const rawTs = headers["x-webhook-timestamp"];
  const signature = Array.isArray(rawSig) ? rawSig[0] : rawSig;
  const timestamp = Array.isArray(rawTs) ? rawTs[0] : rawTs;

  if (!signature || !timestamp) {
    return false;
  }

  // Replay protection: validate timestamp freshness (supports unix ms or unix seconds)
  const parsedTs = Number(timestamp);
  if (!Number.isFinite(parsedTs) || parsedTs <= 0) {
    return false;
  }
  const tsMs = parsedTs < 1e12 ? parsedTs * 1000 : parsedTs;
  const nowMs = options.nowMs ?? Date.now();
  const maxAgeMs = options.maxAgeMs ?? 5 * 60 * 1000;
  if (Math.abs(nowMs - tsMs) > maxAgeMs) {
    return false;
  }

  const bodyString = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
  const expectedBase64 = crypto
    .createHmac("sha256", webhookSecret.trim())
    .update(`${timestamp}${bodyString}`, "utf8")
    .digest("base64");

  const providedBuf = Buffer.from(signature.trim(), "utf8");
  const expectedBuf = Buffer.from(expectedBase64, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
