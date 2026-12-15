import type { User } from "../generated/prisma/client.js";
import { prisma } from "./prisma.js";

/**
 * Reconciles a PRO user's entitlement against Subscription.currentPeriodEnd.
 * If the user is marked PRO and has ACTIVE subscriptions that have ALL passed
 * currentPeriodEnd, atomically marks them EXPIRED, resets planTier to STARTER,
 * and pauses excess InstagramAccount rows beyond the Starter cap (1).
 *
 * Users set to PRO directly without Subscription rows (e.g. unit test fixtures)
 * are left untouched.
 */
export async function reconcileUserPlanEntitlement(user: User): Promise<User> {
  if (user.planTier !== "PRO") {
    return user;
  }

  const activeSubs = await prisma.subscription.findMany({
    where: {
      userId: user.id,
      status: "ACTIVE",
    },
    select: {
      id: true,
      currentPeriodEnd: true,
    },
  });

  if (activeSubs.length === 0) {
    return user;
  }

  const nowMs = Date.now();
  const hasUnexpiredSub = activeSubs.some(
    (sub) => sub.currentPeriodEnd === null || sub.currentPeriodEnd.getTime() > nowMs
  );

  if (hasUnexpiredSub) {
    return user;
  }

  const expiredIds = activeSubs.map((s) => s.id);

  await prisma.$transaction(async (tx) => {
    await tx.subscription.updateMany({
      where: { id: { in: expiredIds } },
      data: { status: "EXPIRED" },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { planTier: "STARTER" },
    });

    const userAccounts = await tx.instagramAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });

    if (userAccounts.length > 1) {
      await tx.instagramAccount.updateMany({
        where: { id: { in: userAccounts.slice(1).map((a) => a.id) } },
        data: { isActive: false },
      });
    }
  });

  return {
    ...user,
    planTier: "STARTER",
  };
}
