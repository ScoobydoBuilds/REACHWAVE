import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { verifyRazorpayPaymentSignature } from "./lib/razorpay.js";
import {
  CREATOR_PRO_AMOUNT_PAISE,
  CREATOR_PRO_CURRENCY,
  createOrderSchema,
  validateFetchedOrderForUser,
  verifyPaymentSchema,
} from "./controllers/payment.controller.js";
import { metaOAuthService } from "./services/meta-oauth.service.js";

test("Razorpay HMAC-SHA256 signature verification succeeds for valid signatures and rejects tampering", () => {
  const secret = "test_rzp_secret_key_123456";
  const orderId = "order_Q8xK2m9aL1";
  const paymentId = "pay_Q8xK2m9aL2";

  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`, "utf8")
    .digest("hex");

  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret), true);
  assert.equal(verifyRazorpayPaymentSignature(orderId, "pay_tampered", validSig, secret), false);
  assert.equal(verifyRazorpayPaymentSignature("order_tampered", paymentId, validSig, secret), false);
  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, "deadbeef", secret), false);
  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, ""), false);
});

test("[CRIT-01] Server ignores client-sent amount and validateFetchedOrderForUser enforces 5000 paise INR and userId match", () => {
  assert.equal(CREATOR_PRO_AMOUNT_PAISE, 5000);
  assert.equal(CREATOR_PRO_CURRENCY, "INR");

  // Client-sent amount (e.g. ₹1 = 100 paise) is stripped/ignored by createOrderSchema
  const parsed = createOrderSchema.safeParse({ amount: 100, currency: "USD", receipt: "rcpt_1" });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal("amount" in parsed.data, false);
    assert.equal(parsed.data.receipt, "rcpt_1");
  }

  // Authoritative Razorpay order check enforces paid status, 5000 paise amount & amount_paid, INR, and userId match
  assert.equal(
    validateFetchedOrderForUser(
      { status: "paid", amount: 5000, amount_paid: 5000, currency: "INR", notes: { userId: "usr_1" } },
      "usr_1"
    ).valid,
    true
  );
  assert.equal(
    validateFetchedOrderForUser(
      { status: "attempted", amount: 5000, amount_paid: 0, currency: "INR", notes: { userId: "usr_1" } },
      "usr_1"
    ).valid,
    false
  );
  assert.equal(
    validateFetchedOrderForUser(
      { status: "paid", amount: 100, amount_paid: 100, currency: "INR", notes: { userId: "usr_1" } },
      "usr_1"
    ).valid,
    false
  );
  assert.equal(
    validateFetchedOrderForUser(
      { status: "paid", amount: 5000, amount_paid: 5000, currency: "USD", notes: { userId: "usr_1" } },
      "usr_1"
    ).valid,
    false
  );
  assert.equal(
    validateFetchedOrderForUser(
      { status: "paid", amount: 5000, amount_paid: 5000, currency: "INR", notes: { userId: "usr_victim" } },
      "usr_attacker"
    ).valid,
    false
  );

  assert.equal(
    verifyPaymentSchema.safeParse({
      razorpay_order_id: "order_1",
      razorpay_payment_id: "pay_1",
    }).success,
    false
  );
  assert.equal(
    verifyPaymentSchema.safeParse({
      razorpay_order_id: "order_1",
      razorpay_payment_id: "pay_1",
      razorpay_signature: "sig_1",
    }).success,
    true
  );
});

test("[MED-01] metaOAuthService.sendPublicCommentReply posts to graph.facebook.com/{version}/{comment_id}/replies", async () => {
  const originalFetch = globalThis.fetch;
  const prevAppId = process.env.META_APP_ID;
  let capturedUrl = "";
  let capturedAuth = "";
  let capturedBody = "";

  try {
    process.env.META_APP_ID = "test_app_id";
    globalThis.fetch = (async (input: any, init?: any) => {
      capturedUrl = typeof input === "string" ? input : input.url;
      capturedAuth = init?.headers?.Authorization || "";
      capturedBody = String(init?.body || "");
      return new Response(JSON.stringify({ id: "179000001_reply" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const reply = await metaOAuthService.sendPublicCommentReply(
      "17988888",
      "EAAG_test_token",
      "Check your DMs @creator!"
    );

    assert.equal(reply.id, "179000001_reply");
    assert.ok(capturedUrl.endsWith("/17988888/replies"));
    assert.equal(capturedAuth, "Bearer EAAG_test_token");
    assert.deepEqual(JSON.parse(capturedBody), { message: "Check your DMs @creator!" });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevAppId === undefined) delete process.env.META_APP_ID;
    else process.env.META_APP_ID = prevAppId;
  }
});
