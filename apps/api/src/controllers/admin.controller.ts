import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";

function getClientIp(req: Request): string {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function buildAuditData(
  req: Request,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>
) {
  return {
    adminClerkId: req.clerkId || "unknown",
    adminEmail: req.user?.email || "unknown",
    action,
    targetType,
    targetId,
    metadata: metadata ? JSON.stringify(metadata) : null,
    ipAddress: getClientIp(req),
  };
}

export async function getAdminOverview(_req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsers7d,
      proUsers,
      activeSubAgg,
      totalIgAccounts,
      webhookErrors,
      expiringTokens,
      activeRules,
      totalRules,
      sent30d,
      failed30d,
      skipped30d,
      lockCount,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { planTier: "PRO" } }),
      prisma.subscription.aggregate({
        where: { status: "ACTIVE" },
        _sum: { amountInr: true },
      }),
      prisma.instagramAccount.count(),
      prisma.instagramAccount.count({ where: { webhookSetupError: { not: null } } }),
      prisma.instagramAccount.count({
        where: { tokenExpiresAt: { lte: sevenDaysFromNow, gte: now } },
      }),
      prisma.automationRule.count({ where: { isActive: true } }),
      prisma.automationRule.count(),
      prisma.automationExecution.count({
        where: { status: "SUCCESS", executedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.automationExecution.count({
        where: { status: "FAILED", executedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.automationExecution.count({
        where: { status: "SKIPPED", executedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.commentReplyLock.count(),
    ]);

    const deliveryTotal = sent30d + failed30d;
    const deliveryRate =
      deliveryTotal > 0 ? Number(((sent30d / deliveryTotal) * 100).toFixed(1)) : 100;
    const mrrInr = activeSubAgg._sum.amountInr ?? 0;

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalUsers,
          newUsers7d,
          proUsers,
          mrrInr,
          totalIgAccounts,
          activeRules,
          totalRules,
          sent30d,
          failed30d,
          skipped30d,
          deliveryRate,
        },
        health: {
          apiStatus: "operational",
          dbStatus: "operational",
          webhookErrors,
          expiringTokens,
          lockCount,
        },
      },
    });
  } catch (error) {
    sendServerError(res, "AdminOverview", "Failed to load admin overview", error);
  }
}

export async function getAdminUsers(_req: Request, res: Response): Promise<void> {
  try {
    // Explicit select ensures accessTokenEncrypted is NEVER returned to the admin UI
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        clerkId: true,
        email: true,
        firstName: true,
        lastName: true,
        planTier: true,
        isSuspended: true,
        createdAt: true,
        instagramAccounts: {
          select: {
            id: true,
            username: true,
            webhookSubscribed: true,
            webhookSetupError: true,
            tokenExpiresAt: true,
            isActive: true,
          },
        },
        _count: {
          select: {
            automationRules: true,
            instagramAccounts: true,
          },
        },
      },
    });

    res.status(200).json({ success: true, data: users });
  } catch (error) {
    sendServerError(res, "AdminUsers", "Failed to load users", error);
  }
}

export async function inspectAdminUser(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");

    const snapshot = await prisma.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({
        where: { id },
        select: {
          id: true,
          clerkId: true,
          email: true,
          firstName: true,
          lastName: true,
          planTier: true,
          isSuspended: true,
          createdAt: true,
          instagramAccounts: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              username: true,
              webhookSubscribed: true,
              webhookSetupError: true,
              tokenExpiresAt: true,
              isActive: true,
            },
          },
          automationRules: {
            orderBy: { createdAt: "desc" },
            take: 25,
            select: {
              id: true,
              name: true,
              isActive: true,
              matchType: true,
              keywords: true,
              dmCtaUrl: true,
              instagramAccount: { select: { username: true } },
            },
          },
          supportTickets: {
            orderBy: { createdAt: "desc" },
            take: 10,
            select: {
              id: true,
              subject: true,
              status: true,
              priority: true,
              createdAt: true,
            },
          },
        },
      });

      if (!targetUser) {
        return null;
      }

      const recentExecutions = await tx.automationExecution.findMany({
        where: { automationRule: { userId: id } },
        orderBy: { executedAt: "desc" },
        take: 15,
        select: {
          id: true,
          commenterUsername: true,
          status: true,
          skipReason: true,
          executedAt: true,
          automationRule: { select: { name: true } },
        },
      });

      await tx.adminAuditLog.create({
        data: buildAuditData(req, "USER_VIEW_AS_INSPECTED", "User", id, {
          email: targetUser.email,
        }),
      });

      return { ...targetUser, recentExecutions };
    });

    if (!snapshot) {
      res.status(404).json({ success: false, error: "User not found" });
      return;
    }

    res.status(200).json({ success: true, data: snapshot });
  } catch (error) {
    sendServerError(res, "AdminInspectUser", "Failed to inspect user workspace", error);
  }
}

export async function updateAdminUser(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");
    const { isSuspended, planTier } = req.body as {
      isSuspended?: boolean;
      planTier?: "STARTER" | "PRO";
    };

    const data: { isSuspended?: boolean; planTier?: "STARTER" | "PRO" } = {};
    if (typeof isSuspended === "boolean") data.isSuspended = isSuspended;
    if (planTier === "STARTER" || planTier === "PRO") data.planTier = planTier;

    const action =
      typeof isSuspended === "boolean"
        ? isSuspended
          ? "USER_SUSPENDED"
          : "USER_UNSUSPENDED"
        : "USER_PLAN_UPDATED";

    const updated = await prisma.$transaction(async (tx) => {
      const userRecord = await tx.user.update({
        where: { id },
        data,
        select: { id: true, email: true, planTier: true, isSuspended: true },
      });

      // Keep Subscription records & excess IG account states synchronized with admin plan changes
      if (planTier === "PRO") {
        const existingActive = await tx.subscription.findFirst({
          where: { userId: id, status: "ACTIVE" },
        });
        if (!existingActive) {
          await tx.subscription.create({
            data: {
              userId: id,
              planTier: "PRO",
              status: "ACTIVE",
              amountInr: 50,
              gatewayRef: `ADMIN_GRANT:${id}:${Date.now()}`,
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
        }
        // Re-enable previously paused IG accounts up to Pro cap (5)
        const allUserAccounts = await tx.instagramAccount.findMany({
          where: { userId: id },
          orderBy: { createdAt: "asc" },
          select: { id: true },
          take: 5,
        });
        if (allUserAccounts.length > 0) {
          await tx.instagramAccount.updateMany({
            where: { id: { in: allUserAccounts.map((a) => a.id) } },
            data: { isActive: true },
          });
        }
      } else if (planTier === "STARTER") {
        await tx.subscription.updateMany({
          where: { userId: id, status: "ACTIVE" },
          data: {
            status: "CANCELLED",
            cancelledAt: new Date(),
            cancelReason: "Admin plan downgrade to STARTER",
          },
        });

        // Starter allows 1 active Instagram account: pause any excess accounts beyond the primary oldest 1
        const userAccounts = await tx.instagramAccount.findMany({
          where: { userId: id },
          orderBy: { createdAt: "asc" },
          select: { id: true },
        });
        if (userAccounts.length > 1) {
          const excessIds = userAccounts.slice(1).map((a) => a.id);
          await tx.instagramAccount.updateMany({
            where: { id: { in: excessIds } },
            data: { isActive: false },
          });
        }
      }

      await tx.adminAuditLog.create({
        data: buildAuditData(req, action, "User", id, data),
      });
      return userRecord;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    sendServerError(res, "AdminUpdateUser", "Failed to update user", error);
  }
}

export async function getAdminBilling(_req: Request, res: Response): Promise<void> {
  try {
    const [subscriptions, coupons] = await Promise.all([
      prisma.subscription.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      prisma.couponCode.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    const activeCount = subscriptions.filter((s) => s.status === "ACTIVE").length;
    const cancelledCount = subscriptions.filter((s) => s.status === "CANCELLED").length;
    const pastDueCount = subscriptions.filter((s) => s.status === "PAST_DUE").length;
    const mrrInr = subscriptions
      .filter((s) => s.status === "ACTIVE")
      .reduce((acc, s) => acc + s.amountInr, 0);

    res.status(200).json({
      success: true,
      data: {
        summary: { mrrInr, activeCount, cancelledCount, pastDueCount },
        subscriptions,
        coupons,
      },
    });
  } catch (error) {
    sendServerError(res, "AdminBilling", "Failed to load billing data", error);
  }
}

export async function createAdminCoupon(req: Request, res: Response): Promise<void> {
  try {
    const { code, discountLabel, percentOff, maxUses } = req.body as {
      code: string;
      discountLabel: string;
      percentOff: number;
      maxUses: number;
    };

    const coupon = await prisma.$transaction(async (tx) => {
      const created = await tx.couponCode.create({
        data: {
          code,
          discountLabel,
          percentOff,
          maxUses,
        },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "COUPON_CREATED", "CouponCode", created.id, {
          code,
          percentOff,
          maxUses,
        }),
      });
      return created;
    });

    res.status(201).json({ success: true, data: coupon });
  } catch (error) {
    sendServerError(res, "AdminCreateCoupon", "Failed to create coupon", error);
  }
}

export async function getAdminAutomations(_req: Request, res: Response): Promise<void> {
  try {
    const [rules, recentExecutions] = await Promise.all([
      prisma.automationRule.findMany({
        orderBy: { updatedAt: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          isActive: true,
          matchType: true,
          keywords: true,
          dmCtaUrl: true,
          updatedAt: true,
          instagramAccount: { select: { username: true, webhookSubscribed: true } },
          _count: { select: { executions: true } },
        },
      }),
      prisma.automationExecution.findMany({
        orderBy: { executedAt: "desc" },
        take: 30,
        select: {
          id: true,
          commenterUsername: true,
          status: true,
          skipReason: true,
          executedAt: true,
          automationRule: { select: { name: true } },
          instagramAccount: { select: { username: true } },
        },
      }),
    ]);

    res.status(200).json({ success: true, data: { rules, recentExecutions } });
  } catch (error) {
    sendServerError(res, "AdminAutomations", "Failed to load automations", error);
  }
}

export async function toggleAdminRule(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");
    const { isActive } = req.body as { isActive: boolean };

    const updated = await prisma.$transaction(async (tx) => {
      const rule = await tx.automationRule.update({
        where: { id },
        data: { isActive },
        select: { id: true, name: true, isActive: true },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(
          req,
          isActive ? "RULE_RESUMED" : "RULE_EMERGENCY_PAUSED",
          "AutomationRule",
          id,
          { isActive }
        ),
      });
      return rule;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    sendServerError(res, "AdminToggleRule", "Failed to update rule", error);
  }
}

export async function getAdminSupport(_req: Request, res: Response): Promise<void> {
  try {
    const tickets = await prisma.supportTicket.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            instagramAccounts: {
              select: { username: true, webhookSubscribed: true, webhookSetupError: true },
            },
          },
        },
      },
    });
    res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    sendServerError(res, "AdminSupport", "Failed to load support tickets", error);
  }
}

export async function updateAdminTicket(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");
    const { status, adminReply } = req.body as {
      status?: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
      adminReply?: string;
    };

    const updated = await prisma.$transaction(async (tx) => {
      const ticket = await tx.supportTicket.update({
        where: { id },
        data: {
          ...(status ? { status } : {}),
          ...(typeof adminReply === "string" ? { adminReply } : {}),
        },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "TICKET_UPDATED", "SupportTicket", id, {
          status: ticket.status,
          hasReply: Boolean(ticket.adminReply),
        }),
      });
      return ticket;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    sendServerError(res, "AdminUpdateTicket", "Failed to update support ticket", error);
  }
}

export async function getAdminSecurity(_req: Request, res: Response): Promise<void> {
  try {
    const [auditLogs, blockedDomains, deletionRequests] = await Promise.all([
      prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.blockedDomain.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.dataDeletionRequest.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);

    res.status(200).json({
      success: true,
      data: { auditLogs, blockedDomains, deletionRequests },
    });
  } catch (error) {
    sendServerError(res, "AdminSecurity", "Failed to load security data", error);
  }
}

export async function addBlockedDomain(req: Request, res: Response): Promise<void> {
  try {
    const { domain, reason } = req.body as { domain: string; reason?: string };

    const created = await prisma.$transaction(async (tx) => {
      const record = await tx.blockedDomain.create({
        data: {
          domain,
          reason: reason || null,
          addedByClerkId: req.clerkId || "unknown",
        },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "DOMAIN_BLOCKED", "BlockedDomain", record.id, { domain }),
      });
      return record;
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    sendServerError(res, "AdminAddDomain", "Failed to block domain", error);
  }
}

export async function removeBlockedDomain(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");
    const deleted = await prisma.$transaction(async (tx) => {
      const record = await tx.blockedDomain.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "DOMAIN_UNBLOCKED", "BlockedDomain", id, {
          domain: record.domain,
        }),
      });
      return record;
    });
    res.status(200).json({ success: true, data: deleted });
  } catch (error) {
    sendServerError(res, "AdminRemoveDomain", "Failed to remove blocked domain", error);
  }
}

export async function createAdminDeletionRequest(req: Request, res: Response): Promise<void> {
  try {
    const { targetHandle } = req.body as { targetHandle: string };
    const requestCode = `DEL-${Date.now().toString(36).toUpperCase()}`;

    const [matchedAccount, matchedUserByEmail] = await Promise.all([
      prisma.instagramAccount.findFirst({
        where: { username: { equals: targetHandle, mode: "insensitive" } },
        select: { userId: true },
      }),
      prisma.user.findFirst({
        where: { email: { equals: targetHandle, mode: "insensitive" } },
        select: { id: true },
      }),
    ]);

    const resolvedUserId = matchedAccount?.userId ?? matchedUserByEmail?.id ?? null;

    const created = await prisma.$transaction(async (tx) => {
      const record = await tx.dataDeletionRequest.create({
        data: {
          requestCode,
          targetHandle,
          userId: resolvedUserId,
          status: "PENDING",
        },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "DATA_DELETION_QUEUED", "DataDeletionRequest", record.id, {
          requestCode,
          targetHandle,
          resolvedUserId,
        }),
      });
      return record;
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    sendServerError(res, "AdminCreateDeletion", "Failed to create data deletion request", error);
  }
}

export async function purgeAdminDeletionRequest(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || "");

    const existing = await prisma.dataDeletionRequest.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: "Data deletion request not found" });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Match accounts by saved userId, user email, or Instagram username
      const accountOrFilters: Array<Record<string, unknown>> = [
        { username: { equals: existing.targetHandle, mode: "insensitive" } },
        { user: { email: { equals: existing.targetHandle, mode: "insensitive" } } },
      ];
      if (existing.userId) {
        accountOrFilters.push({ userId: existing.userId });
      }

      const matchingAccounts = await tx.instagramAccount.findMany({
        where: { OR: accountOrFilters },
        select: { id: true },
      });
      const accountIds = matchingAccounts.map((a) => a.id);

      let deletedLocks = 0;
      let deletedAccounts = 0;

      if (accountIds.length > 0) {
        const lockDel = await tx.commentReplyLock.deleteMany({
          where: { instagramAccountId: { in: accountIds } },
        });
        deletedLocks = lockDel.count;

        const igDel = await tx.instagramAccount.deleteMany({
          where: { id: { in: accountIds } },
        });
        deletedAccounts = igDel.count;
      }

      const record = await tx.dataDeletionRequest.update({
        where: { id },
        data: {
          status: "PURGED",
          completedAt: new Date(),
        },
      });

      await tx.adminAuditLog.create({
        data: buildAuditData(req, "DATA_DELETION_PURGED", "DataDeletionRequest", id, {
          requestCode: existing.requestCode,
          targetHandle: existing.targetHandle,
          deletedAccounts,
          deletedLocks,
        }),
      });

      return record;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    sendServerError(res, "AdminPurgeDeletion", "Failed to purge data deletion request", error);
  }
}

export async function getAdminSystem(_req: Request, res: Response): Promise<void> {
  try {
    const settings = await prisma.systemSetting.findMany();
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    res.status(200).json({ success: true, data: map });
  } catch (error) {
    sendServerError(res, "AdminSystem", "Failed to load system settings", error);
  }
}

export async function updateAdminSetting(req: Request, res: Response): Promise<void> {
  try {
    const { key, value } = req.body as { key: string; value: string };

    const setting = await prisma.$transaction(async (tx) => {
      const record = await tx.systemSetting.upsert({
        where: { key },
        create: { key, value, updatedByClerkId: req.clerkId || null },
        update: { value, updatedByClerkId: req.clerkId || null },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "SYSTEM_SETTING_UPDATED", "SystemSetting", key, { value }),
      });
      return record;
    });

    res.status(200).json({ success: true, data: setting });
  } catch (error) {
    sendServerError(res, "AdminUpdateSetting", "Failed to update system setting", error);
  }
}

export async function pruneOldLocks(req: Request, res: Response): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await prisma.$transaction(async (tx) => {
      const del = await tx.commentReplyLock.deleteMany({
        where: { createdAt: { lt: cutoff } },
      });
      await tx.adminAuditLog.create({
        data: buildAuditData(req, "LOCKS_PRUNED", "CommentReplyLock", "bulk", {
          deletedCount: del.count,
        }),
      });
      return del;
    });

    res.status(200).json({ success: true, data: { deletedCount: result.count } });
  } catch (error) {
    sendServerError(res, "AdminPruneLocks", "Failed to prune old locks", error);
  }
}
