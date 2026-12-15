import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { prisma } from "../lib/prisma.js";
import { isAdminClerkId } from "./admin.middleware.js";
import { isTestAuthBypassEnabled } from "./auth.middleware.js";

function resolveCallerClerkId(req: Request): string | null | undefined {
  if (req.clerkId) {
    return req.clerkId;
  }
  if (isTestAuthBypassEnabled() && typeof req.headers["x-test-clerk-id"] === "string") {
    return req.headers["x-test-clerk-id"];
  }
  try {
    return getAuth(req)?.userId;
  } catch {
    return null;
  }
}

/**
 * Blocks mutating user API requests with 503 when Dashboard Maintenance Mode is enabled,
 * while allowing allowlisted admins to continue operating even before requireUser runs.
 */
export async function rejectWhenMaintenanceMode(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clerkId = resolveCallerClerkId(req);
    if (isAdminClerkId(clerkId)) {
      next();
      return;
    }

    const setting = await prisma.systemSetting.findUnique({
      where: { key: "maintenanceMode" },
      select: { value: true },
    });

    if (setting?.value === "true") {
      res.status(503).json({
        success: false,
        code: "MAINTENANCE_MODE",
        error: "Reachwave is temporarily in maintenance mode. Please try again shortly.",
      });
      return;
    }

    next();
  } catch (error) {
    console.error(
      "[MaintenanceMiddleware] Failed to check maintenanceMode; failing closed:",
      error instanceof Error ? error.message : String(error)
    );
    res.status(503).json({
      success: false,
      code: "MAINTENANCE_MODE",
      error: "Service temporarily unavailable. Please try again shortly.",
    });
  }
}
