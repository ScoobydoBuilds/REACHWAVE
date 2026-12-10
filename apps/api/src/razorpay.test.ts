import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { verifyRazorpayPaymentSignature } from "./lib/razorpay.js";
import {
  createOrderSchema,
  verifyPaymentSchema,
} from "./controllers/payment.controller.js";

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

test("Razorpay order and verify Zod schemas enforce minimum 100 paise and required fields", () => {
  assert.equal(createOrderSchema.safeParse({ amount: 99, currency: "INR" }).success, false);
  assert.equal(createOrderSchema.safeParse({ amount: 100, currency: "INR" }).success, true);

  const defaultOrder = createOrderSchema.safeParse({});
  assert.equal(defaultOrder.success, true);
  if (defaultOrder.success) {
    assert.equal(defaultOrder.data.amount, 5000);
    assert.equal(defaultOrder.data.currency, "INR");
  }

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
