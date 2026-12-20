import { z } from "zod";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";
import {
  getRazorpayClient,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../lib/razorpay.js";

/**
 * Authoritative server-side price for Creator Pro (₹50 = 5000 paise).
 * Client-supplied amount/currency values are never trusted.
 */
export const CREATOR_PRO_AMOUNT_PAISE = 5000;
export const CREATOR_PRO_CURRENCY = "INR" as const;

export const createOrderSchema = z.object({
  receipt: z.string().trim().min(1).max(40).optional(),
});

export const verifyPaymentSchema = z
  .object({
    razorpay_order_id: z.string().trim().min(1, "razorpay_order_id is required"),
    razorpay_payment_id: z.string().trim().min(1, "razorpay_payment_id is required"),
    razorpay_signature: z.string().trim().min(1, "razorpay_signature is required"),
  })
  .strict();

export function validateFetchedOrderForUser(
  order:
    | {
        amount?: number | string;
        amount_paid?: number | string;
        status?: string;
        currency?: string;
        notes?: unknown;
      }
    | null
    | undefined,
  expectedUserId: string
): { valid: boolean; reason?: string } {
  if (!order) {
    return { valid: false, reason: "Order not found on Razorpay" };
  }
  if (order.status !== "paid") {
    return {
      valid: false,
      reason: `Order is not settled on Razorpay (status: ${order.status || "unknown"})`,
    };
  }
  if (Number(order.amount) !== CREATOR_PRO_AMOUNT_PAISE) {
    return {
      valid: false,
      reason: `Order amount mismatch: expected ${CREATOR_PRO_AMOUNT_PAISE} paise`,
    };
  }
  if (Number(order.amount_paid) < CREATOR_PRO_AMOUNT_PAISE) {
    return {
      valid: false,
      reason: `Order amount_paid insufficient: expected at least ${CREATOR_PRO_AMOUNT_PAISE} paise`,
    };
  }
  if (order.currency !== CREATOR_PRO_CURRENCY) {
    return {
      valid: false,
      reason: `Order currency mismatch: expected ${CREATOR_PRO_CURRENCY}`,
    };
  }
  const notes =
    typeof order.notes === "object" && order.notes !== null
      ? (order.notes as Record<string, unknown>)
      : null;
  if (!notes || notes.userId !== expectedUserId) {
    return {
      valid: false,
      reason: "Order ownership mismatch: order was not created for this user",
    };
  }
  return { valid: true };
}

/**
 * POST /api/create-order (and POST /api/payments/create-order)
 * Creates a ₹50 (5000 paise) Creator Pro Razorpay order bound to req.user.id.
 */
export async function createRazorpayOrder(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const { receipt } = (req.body || {}) as { receipt?: string };

    const razorpay = getRazorpayClient();
    const safeReceipt = (receipt || `rw_${Date.now()}`).slice(0, 40);

    const order = await razorpay.orders.create({
      amount: CREATOR_PRO_AMOUNT_PAISE,
      currency: CREATOR_PRO_CURRENCY,
      receipt: safeReceipt,
      notes: {
        userId: user.id,
        planTier: "PRO",
      },
    });

    res.status(200).json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    const status = error?.statusCode === 401 ? 401 : 500;
    if (status === 401) {
      res.status(401).json({
        success: false,
        error: "Razorpay authentication failed: check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET",
      });
      return;
    }
    sendServerError(res, "RazorpayCreateOrder", "Failed to create Razorpay order", error, 500);
  }
}

/**
 * POST /api/verify-payment (and POST /api/payments/verify-payment)
 * Verifies Razorpay HMAC-SHA256 signature, fetches the authoritative order from Razorpay
 * to confirm amount === 5000, currency === "INR", and notes.userId === req.user.id,
 * and idempotently upgrades the user to Creator Pro.
 */
export async function verifyRazorpayPayment(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    };

    const isValidSignature = verifyRazorpayPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValidSignature) {
      res.status(400).json({
        success: false,
        verified: false,
        error: "Invalid payment signature. Payment was not marked as paid.",
      });
      return;
    }

    const razorpay = getRazorpayClient();
    const fetchedOrder = await razorpay.orders.fetch(razorpay_order_id);
    const orderCheck = validateFetchedOrderForUser(fetchedOrder, user.id);

    if (!orderCheck.valid) {
      res.status(400).json({
        success: false,
        verified: false,
        error: orderCheck.reason || "Order verification failed",
      });
      return;
    }

    const upgradeStatus = await activateCreatorProForUser(user.id, razorpay_payment_id);

    if (upgradeStatus === "conflict") {
      res.status(409).json({
        success: false,
        verified: false,
        error: "Conflict: payment reference has already been processed",
      });
      return;
    }

    res.status(200).json({
      success: true,
      verified: true,
      planTier: "PRO",
      accountLimit: 5,
      order_id: razorpay_order_id,
      payment_id: razorpay_payment_id,
      message: "Payment verified! Creator Pro is now active (up to 5 Instagram accounts).",
    });
  } catch (error) {
    sendServerError(res, "RazorpayVerifyPayment", "Failed to verify payment", error, 500);
  }
}

async function activateCreatorProForUser(
  userId: string,
  gatewayRef: string,
  webhookEvent?: { eventId: string; eventType: string }
): Promise<"upgraded" | "already_processed" | "duplicate_event" | "conflict"> {
  if (webhookEvent?.eventId) {
    const existingEvent = await prisma.razorpayWebhookEvent.findUnique({
      where: { eventId: webhookEvent.eventId },
      select: { eventId: true },
    });
    if (existingEvent) {
      return "duplicate_event";
    }
  }

  const existingSub = await prisma.subscription.findUnique({
    where: { gatewayRef },
    select: { id: true, userId: true },
  });

  if (existingSub && existingSub.userId !== userId) {
    return "conflict";
  }

  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  try {
    await prisma.$transaction(async (tx) => {
      if (webhookEvent?.eventId) {
        await tx.razorpayWebhookEvent.create({
          data: {
            eventId: webhookEvent.eventId,
            eventType: webhookEvent.eventType,
            gatewayRef,
          },
        });
      }

      if (existingSub && existingSub.userId === userId) {
        return;
      }

      await tx.user.update({
        where: { id: userId },
        data: { planTier: "PRO" },
      });

      // Retire any prior ACTIVE subscriptions so renewals never double-count MRR
      await tx.subscription.updateMany({
        where: {
          userId,
          status: "ACTIVE",
          gatewayRef: { not: gatewayRef },
        },
        data: { status: "EXPIRED" },
      });

      await tx.subscription.upsert({
        where: { gatewayRef },
        update: {},
        create: {
          userId,
          planTier: "PRO",
          status: "ACTIVE",
          amountInr: 50,
          gatewayRef,
          currentPeriodEnd: periodEnd,
        },
      });

      // Re-enable up to 5 connected Instagram accounts on Creator Pro
      const accounts = await tx.instagramAccount.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: { id: true },
        take: 5,
      });
      if (accounts.length > 0) {
        await tx.instagramAccount.updateMany({
          where: { id: { in: accounts.map((a) => a.id) } },
          data: { isActive: true },
        });
      }
    });

    return existingSub ? "already_processed" : "upgraded";
  } catch (txErr: any) {
    // Idempotent handling if duplicate webhook event or concurrent verify call hits @unique
    if (txErr?.code === "P2002") {
      if (webhookEvent?.eventId) {
        const racedEvent = await prisma.razorpayWebhookEvent.findUnique({
          where: { eventId: webhookEvent.eventId },
          select: { eventId: true },
        });
        if (racedEvent) {
          return "duplicate_event";
        }
      }
      const racedSub = await prisma.subscription.findUnique({
        where: { gatewayRef },
        select: { userId: true },
      });
      if (racedSub && racedSub.userId !== userId) {
        return "conflict";
      }
      return "already_processed";
    }
    throw txErr;
  }
}

export interface RazorpayWebhookProcessResult {
  handled: boolean;
  status: "upgraded" | "already_processed" | "duplicate_event" | "ignored" | "invalid_payload" | "conflict";
  eventType?: string;
}

export async function processRazorpayWebhookPayload(
  payload: any,
  eventId?: string
): Promise<RazorpayWebhookProcessResult> {
  const eventType = typeof payload?.event === "string" ? payload.event : "";
  if (eventType !== "payment.captured" && eventType !== "order.paid") {
    return { handled: false, status: "ignored", eventType };
  }

  const paymentEntity = payload?.payload?.payment?.entity;
  const orderEntity = payload?.payload?.order?.entity;

  const amount =
    eventType === "order.paid"
      ? Number(orderEntity?.amount_paid ?? orderEntity?.amount ?? paymentEntity?.amount)
      : Number(paymentEntity?.amount);
  const currency =
    eventType === "order.paid"
      ? orderEntity?.currency ?? paymentEntity?.currency
      : paymentEntity?.currency;
  const notes =
    (typeof paymentEntity?.notes === "object" && paymentEntity?.notes !== null
      ? paymentEntity.notes
      : null) ??
    (typeof orderEntity?.notes === "object" && orderEntity?.notes !== null
      ? orderEntity.notes
      : null);
  const userId = typeof notes?.userId === "string" ? notes.userId.trim() : "";
  const gatewayRef =
    typeof paymentEntity?.id === "string" && paymentEntity.id.trim()
      ? paymentEntity.id.trim()
      : typeof orderEntity?.id === "string" && orderEntity.id.trim()
        ? orderEntity.id.trim()
        : "";

  if (
    !Number.isFinite(amount) ||
    amount < CREATOR_PRO_AMOUNT_PAISE ||
    currency !== CREATOR_PRO_CURRENCY ||
    !userId ||
    !gatewayRef
  ) {
    return { handled: false, status: "invalid_payload", eventType };
  }

  const result = await activateCreatorProForUser(
    userId,
    gatewayRef,
    eventId ? { eventId, eventType } : undefined
  );

  return { handled: true, status: result, eventType };
}

/**
 * POST /api/webhooks/razorpay
 * Verifies X-Razorpay-Signature against raw HTTP body using dedicated RAZORPAY_WEBHOOK_SECRET,
 * deduplicates via x-razorpay-event-id, and idempotently upgrades Creator Pro for
 * payment.captured and order.paid events.
 */
export async function handleRazorpayWebhook(req: Request, res: Response): Promise<void> {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    console.error("[Razorpay Webhook] Missing RAZORPAY_WEBHOOK_SECRET in environment variables.");
    res.status(500).json({
      success: false,
      error: "Server configuration error: missing webhook secret",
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

  const signature = req.headers["x-razorpay-signature"];
  if (typeof signature !== "string" || !signature.trim()) {
    res.status(401).json({
      success: false,
      error: "Missing X-Razorpay-Signature header",
    });
    return;
  }

  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    res.status(401).json({
      success: false,
      error: "Invalid X-Razorpay-Signature signature",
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

  const rawEventId = req.headers["x-razorpay-event-id"];
  const eventId =
    typeof rawEventId === "string" && rawEventId.trim()
      ? rawEventId.trim().slice(0, 128)
      : undefined;

  if (process.env.NODE_ENV !== "test") {
    // Return 200 promptly so Razorpay never times out or retries unnecessarily
    res.status(200).json({
      success: true,
      received: true,
    });

    void processRazorpayWebhookPayload(payload, eventId).catch((error) => {
      console.error(
        "[Razorpay Webhook] Async error processing event:",
        error instanceof Error ? error.message : "Unknown error"
      );
    });
    return;
  }

  try {
    const result = await processRazorpayWebhookPayload(payload, eventId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error(
      "[Razorpay Webhook] Error processing event:",
      error instanceof Error ? error.message : "Unknown error"
    );
    res.status(200).json({
      success: false,
      error: "Error processing webhook payload",
    });
  }
}
