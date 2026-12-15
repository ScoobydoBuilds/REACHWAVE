import { z } from "zod";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";
import { getRazorpayClient, verifyRazorpayPaymentSignature } from "../lib/razorpay.js";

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

    const existingSub = await prisma.subscription.findUnique({
      where: { gatewayRef: razorpay_payment_id },
      select: { id: true, userId: true },
    });

    if (existingSub && existingSub.userId !== user.id) {
      res.status(409).json({
        success: false,
        verified: false,
        error: "Conflict: payment reference has already been processed",
      });
      return;
    }

    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    try {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { planTier: "PRO" },
        });

        // Retire any prior ACTIVE subscriptions so renewals never double-count MRR
        await tx.subscription.updateMany({
          where: {
            userId: user.id,
            status: "ACTIVE",
            gatewayRef: { not: razorpay_payment_id },
          },
          data: { status: "EXPIRED" },
        });

        await tx.subscription.upsert({
          where: { gatewayRef: razorpay_payment_id },
          update: {},
          create: {
            userId: user.id,
            planTier: "PRO",
            status: "ACTIVE",
            amountInr: 50,
            gatewayRef: razorpay_payment_id,
            currentPeriodEnd: periodEnd,
          },
        });

        // Re-enable up to 5 connected Instagram accounts on Creator Pro
        const accounts = await tx.instagramAccount.findMany({
          where: { userId: user.id },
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
    } catch (txErr: any) {
      // Idempotent handling if two identical verify calls for the same user race on @unique gatewayRef
      if (txErr?.code === "P2002") {
        const racedSub = await prisma.subscription.findUnique({
          where: { gatewayRef: razorpay_payment_id },
          select: { userId: true },
        });
        if (racedSub && racedSub.userId !== user.id) {
          res.status(409).json({
            success: false,
            verified: false,
            error: "Conflict: payment reference has already been processed",
          });
          return;
        }
      } else {
        throw txErr;
      }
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
