import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { prisma } from "../lib/prisma.js";
import { safeErrorDetails } from "../lib/http-error.js";
import { reconcileUserPlanEntitlement } from "../lib/plan-entitlement.js";
import type { User } from "../generated/prisma/client.js";
import { isAdminClerkId } from "./admin.middleware.js";
import { WebhookService } from "../services/webhook.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      clerkId?: string;
      isActorSession?: boolean;
    }
  }
}

/**
 * Requires BOTH NODE_ENV === "test" and ALLOW_TEST_AUTH_BYPASS === "true"
 * before accepting simulated x-test-clerk-id headers.
 */
export function isTestAuthBypassEnabled(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return env.NODE_ENV === "test" && env.ALLOW_TEST_AUTH_BYPASS === "true";
}

export async function requireUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  let clerkId: string | null | undefined = null;
  let isActorSession = false;

  try {
    if (isTestAuthBypassEnabled() && req.headers["x-test-clerk-id"]) {
      clerkId = req.headers["x-test-clerk-id"] as string;
      isActorSession = Boolean(req.headers["x-test-clerk-actor"]);
    } else {
      const auth = getAuth(req);
      clerkId = auth?.userId;
      const claims = auth?.sessionClaims as Record<string, unknown> | null | undefined;
      const agentClaim = (auth as unknown as { agent?: unknown } | undefined)?.agent;
      isActorSession = Boolean(auth?.actor || claims?.act || agentClaim);
    }
  } catch (error) {
    console.error(
      `[AuthMiddleware] Clerk getAuth failed on ${req.method} ${req.originalUrl}:`,
      error instanceof Error ? error.message : String(error)
    );
    res.status(401).json({
      success: false,
      error: "Authentication failed",
      ...safeErrorDetails(error),
    });
    return;
  }

  if (!clerkId) {
    res.status(401).json({
      success: false,
      error: "Unauthorized: Missing or invalid authentication token",
    });
    return;
  }

  try {
    let user = await prisma.user.findUnique({
      where: { clerkId },
    });

    // Auto-provision user from Clerk if not yet persisted via webhook
    if (!user && process.env.NODE_ENV !== "test") {
      try {
        const clerkUser = await clerkClient.users.getUser(clerkId);
        if (clerkUser) {
          const primaryEmail =
            clerkUser.emailAddresses?.find(
              (e) => e.id === clerkUser.primaryEmailAddressId
            )?.emailAddress ||
            clerkUser.emailAddresses?.[0]?.emailAddress ||
            `${clerkId}@clerk.user`;

          user = await WebhookService.upsertUserProfile({
            clerkId,
            email: primaryEmail,
            firstName: clerkUser.firstName,
            lastName: clerkUser.lastName,
            imageUrl: clerkUser.imageUrl,
          });
        }
      } catch (provisionError) {
        console.error(
          `[AuthMiddleware] Failed to auto-provision Clerk user ${clerkId}:`,
          provisionError instanceof Error
            ? provisionError.message
            : String(provisionError)
        );
        // Fall through to 401 if Clerk user lookup fails
      }
    }

    if (!user) {
      res.status(401).json({
        success: false,
        error: "Unauthorized: User account not found in database",
      });
      return;
    }

    user = await reconcileUserPlanEntitlement(user);

    if (user.isSuspended && !isAdminClerkId(clerkId, { isActorSession })) {
      res.status(403).json({
        success: false,
        code: "ACCOUNT_SUSPENDED",
        error: "Forbidden: Your account has been suspended",
      });
      return;
    }

    req.user = user;
    req.clerkId = clerkId;
    req.isActorSession = isActorSession;
    next();
  } catch (error) {
    console.error(
      `[AuthMiddleware] Database lookup failed on ${req.method} ${req.originalUrl}:`,
      error instanceof Error ? error.message : String(error)
    );
    res.status(503).json({
      success: false,
      error: "Service temporarily unavailable: database connection error",
      ...safeErrorDetails(error),
    });
  }
}
