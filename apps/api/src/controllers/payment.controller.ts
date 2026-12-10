import { z } from "zod";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";
import { getRazorpayClient, verifyRazorpayPaymentSignature } from "../lib/razorpay.js";

export const createOrderSchema = z
  .object({
    amount: z
      .number()
      .int("Amount must be an integer in paise")
      .min(100, "Minimum amount is 100 paise (₹1)")
      .max(10_000_000, "Amount exceeds maximum allowed limit")
      .default(5000),
    currency: z.enum(["INR"]).default("INR"),
    receipt: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

export const verifyPaymentSchema = z
  .object({
    razorpay_order_id: z.string().trim().min(1, "razorpay_order_id is required"),
    razorpay_payment_id: z.string().trim().min(1, "razorpay_payment_id is required"),
    razorpay_signature: z.string().trim().min(1, "razorpay_signature is required"),
  })
  .strict();

/**
 * POST /api/create-order (and POST /api/payments/create-order)
 * Creates a Razorpay order via https://api.razorpay.com/v1/orders.
 */
export async function createRazorpayOrder(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const { amount, currency, receipt } = req.body as {
      amount: number;
      currency: "INR";
      receipt?: string;
    };

    const razorpay = getRazorpayClient();
    const safeReceipt = (receipt || `rw_${Date.now()}`).slice(0, 40);

    const order = await razorpay.orders.create({
      amount,
      currency,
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
 * Verifies Razorpay HMAC-SHA256 payment signature and upgrades the user to Creator Pro.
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

    const isValid = verifyRazorpayPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      res.status(400).json({
        success: false,
        verified: false,
        error: "Invalid payment signature. Payment was not marked as paid.",
      });
      return;
    }

    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { planTier: "PRO" },
      });

      const existingSub = await tx.subscription.findFirst({
        where: { gatewayRef: razorpay_payment_id },
      });

      if (!existingSub) {
        await tx.subscription.create({
          data: {
            userId: user.id,
            planTier: "PRO",
            status: "ACTIVE",
            amountInr: 50,
            gatewayRef: razorpay_payment_id,
            currentPeriodEnd: periodEnd,
          },
        });
      }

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
