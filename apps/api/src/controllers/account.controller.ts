import crypto from "node:crypto";
import { z } from "zod";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";
import { isAdminClerkId } from "../middleware/admin.middleware.js";

export const redeemCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Enter a valid coupon code")
      .max(32, "Coupon code cannot exceed 32 characters")
      .transform((val) => val.toUpperCase()),
  })
  .strict();

export async function getAccountStatus(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const [settings, latestSubscription] = await Promise.all([
      prisma.systemSetting.findMany({
        where: {
          key: { in: ["maintenanceMode", "broadcastBanner", "allowNewIgConnections"] },
        },
      }),
      prisma.subscription.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          planTier: true,
          status: true,
          amountInr: true,
          gatewayRef: true,
          currentPeriodEnd: true,
        },
      }),
    ]);

    const settingMap: Record<string, string> = {};
    for (const s of settings) settingMap[s.key] = s.value;

    const isAdmin = isAdminClerkId(req.clerkId);
    const maintenanceMode = !isAdmin && settingMap.maintenanceMode === "true";
    const broadcastBanner = settingMap.broadcastBanner?.trim() || null;
    const allowNewIgConnections = settingMap.allowNewIgConnections !== "false";
    const accountLimit = user.planTier === "PRO" ? 5 : 1;

    res.status(200).json({
      success: true,
      data: {
        userId: user.id,
        email: user.email,
        planTier: user.planTier,
        accountLimit,
        isSuspended: user.isSuspended,
        maintenanceMode,
        broadcastBanner,
        allowNewIgConnections,
        subscription: latestSubscription,
      },
    });
  } catch (error) {
    sendServerError(res, "AccountStatus", "Failed to load account status", error);
  }
}

export async function redeemCoupon(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const { code } = req.body as { code: string };

    const coupon = await prisma.couponCode.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      res.status(404).json({ success: false, error: "Invalid or inactive coupon code" });
      return;
    }

    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      res.status(400).json({ success: false, error: "This coupon code has expired" });
      return;
    }

    if (coupon.usedCount >= coupon.maxUses) {
      res.status(400).json({ success: false, error: "This coupon code has reached its usage limit" });
      return;
    }

    const discountedAmount = Math.max(0, Math.round((50 * (100 - coupon.percentOff)) / 100));
    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const nextUsed = coupon.usedCount + 1;
      await tx.couponCode.update({
        where: { id: coupon.id },
        data: {
          usedCount: nextUsed,
          isActive: nextUsed < coupon.maxUses,
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { planTier: "PRO" },
        select: { id: true, planTier: true },
      });

      const subscription = await tx.subscription.create({
        data: {
          userId: user.id,
          planTier: "PRO",
          status: "ACTIVE",
          amountInr: discountedAmount,
          gatewayRef: `COUPON:${coupon.code}:${crypto.randomUUID()}`,
          currentPeriodEnd: periodEnd,
        },
      });

      return { updatedUser, subscription };
    });

    res.status(200).json({
      success: true,
      message: `Coupon ${coupon.code} applied! Creator Pro unlocked (up to 5 Instagram accounts).`,
      data: {
        planTier: result.updatedUser.planTier,
        accountLimit: 5,
        subscription: result.subscription,
      },
    });
  } catch (error) {
    sendServerError(res, "RedeemCoupon", "Failed to redeem coupon code", error);
  }
}
