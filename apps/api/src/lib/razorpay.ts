import crypto from "node:crypto";
import Razorpay from "razorpay";

/**
 * Creates a Razorpay SDK client strictly from environment variables.
 * Never hardcodes credentials.
 */
export function getRazorpayClient(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    const err = new Error(
      "Missing Razorpay credentials: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET"
    );
    (err as any).statusCode = 401;
    throw err;
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Verifies Razorpay Standard Checkout signature using constant-time HMAC-SHA256:
 *   HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
 *
 * Strictly fail-closed if any parameter or secret is missing.
 */
export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  providedSignature: string,
  keySecret: string | undefined = process.env.RAZORPAY_KEY_SECRET
): boolean {
  if (!orderId || !paymentId || !providedSignature || !keySecret?.trim()) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret.trim())
    .update(`${orderId}|${paymentId}`, "utf8")
    .digest("hex");

  const providedBuf = Buffer.from(providedSignature.trim(), "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Verifies Razorpay webhook X-Razorpay-Signature header using constant-time HMAC-SHA256
 * over the raw HTTP request body and dedicated RAZORPAY_WEBHOOK_SECRET.
 * Never falls back to RAZORPAY_KEY_SECRET. Strictly fail-closed if missing or invalid.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: Buffer | string,
  providedSignature: string | undefined,
  webhookSecret: string | undefined = process.env.RAZORPAY_WEBHOOK_SECRET
): boolean {
  if (!rawBody || !providedSignature || !webhookSecret?.trim()) {
    return false;
  }

  const normalizedProvided = providedSignature.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalizedProvided)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", webhookSecret.trim())
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(normalizedProvided, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
