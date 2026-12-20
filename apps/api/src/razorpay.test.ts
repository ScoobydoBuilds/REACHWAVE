import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "./lib/razorpay.js";
import { prisma } from "./lib/prisma.js";
import { app } from "./server.js";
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

test("Razorpay webhook verifier validates raw-body HMAC-SHA256 with dedicated secret only", () => {
  const secret = "rzp_whsec_test_dedicated_secret_12345";
  const body = JSON.stringify({ event: "payment.captured", payload: {} });
  const sig = crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");

  assert.equal(verifyRazorpayWebhookSignature(body, sig, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(body, sig.toUpperCase(), secret), true);
  assert.equal(verifyRazorpayWebhookSignature(`${body} `, sig, secret), false);
  assert.equal(verifyRazorpayWebhookSignature(body, "bad_sig", secret), false);
  assert.equal(verifyRazorpayWebhookSignature(body, undefined, secret), false);
  assert.equal(verifyRazorpayWebhookSignature(body, sig, ""), false);
});

test("POST /api/webhooks/razorpay enforces signature, event-ID dedup, and idempotent gatewayRef upgrades", async () => {
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = "rzp_whsec_e2e_test_secret_987654321";
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const eventId1 = `evt_rzp_1_${suffix}`;
  const eventId2 = `evt_rzp_2_${suffix}`;
  const paymentId = `pay_rzp_${suffix}`;
  const sign = (raw: string, secret = webhookSecret) =>
    crypto.createHmac("sha256", secret).update(raw, "utf8").digest("hex");

  let createdUserId = "";
  const srv = app.listen(0);
  const addr = srv.address();
  const baseUrl =
    addr && typeof addr === "object" ? `http://127.0.0.1:${addr.port}` : "http://127.0.0.1:0";

  try {
    process.env.RAZORPAY_KEY_SECRET = "should_never_be_used_for_webhooks";
    const user = await prisma.user.create({
      data: {
        clerkId: `clerk_rzp_wh_${suffix}`,
        email: `rzp_wh_${suffix}@reachwave.test`,
        firstName: "Webhook",
        planTier: "STARTER",
      },
    });
    createdUserId = user.id;

    const rawPayload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: paymentId,
            amount: 5000,
            currency: "INR",
            notes: { userId: createdUserId },
          },
        },
      },
    });

    // 1. Fails closed when RAZORPAY_WEBHOOK_SECRET is missing (does not fall back to RAZORPAY_KEY_SECRET)
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    const missingSecretRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sign(rawPayload, process.env.RAZORPAY_KEY_SECRET),
      },
      body: rawPayload,
    });
    assert.equal(missingSecretRes.status, 500);

    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

    // 2. Missing signature returns 401 before any DB write
    const missingSigRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawPayload,
    });
    assert.equal(missingSigRes.status, 401);

    // 3. Invalid signature returns 401 before any DB write
    const badSigRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "0".repeat(64),
      },
      body: rawPayload,
    });
    assert.equal(badSigRes.status, 401);

    // Verify user is still STARTER after rejected webhooks
    const unchanged = await prisma.user.findUnique({ where: { id: createdUserId } });
    assert.equal(unchanged?.planTier, "STARTER");

    // 4. Valid signature upgrades user to PRO
    const validRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sign(rawPayload),
        "x-razorpay-event-id": eventId1,
      },
      body: rawPayload,
    });
    assert.equal(validRes.status, 200);
    const validBody = (await validRes.json()) as any;
    assert.equal(validBody.status, "upgraded");

    const upgraded = await prisma.user.findUnique({ where: { id: createdUserId } });
    assert.equal(upgraded?.planTier, "PRO");

    // 5. Duplicate x-razorpay-event-id returns 200 duplicate_event (no-op)
    const dupEventRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sign(rawPayload),
        "x-razorpay-event-id": eventId1,
      },
      body: rawPayload,
    });
    assert.equal(dupEventRes.status, 200);
    assert.equal(((await dupEventRes.json()) as any).status, "duplicate_event");

    // 6. New event ID referencing already-upgraded gatewayRef returns 200 already_processed (no duplicate sub)
    const dupGatewayRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sign(rawPayload),
        "x-razorpay-event-id": eventId2,
      },
      body: rawPayload,
    });
    assert.equal(dupGatewayRes.status, 200);
    assert.equal(((await dupGatewayRes.json()) as any).status, "already_processed");

    const subCount = await prisma.subscription.count({ where: { gatewayRef: paymentId } });
    assert.equal(subCount, 1);
  } finally {
    await prisma.razorpayWebhookEvent
      .deleteMany({ where: { eventId: { in: [eventId1, eventId2] } } })
      .catch(() => {});
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } }).catch(() => {});
    }
    await new Promise<void>((resolve) => srv.close(() => resolve()));
    if (prevWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;
  }
});
