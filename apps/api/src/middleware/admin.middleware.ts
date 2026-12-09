import type { Request, Response, NextFunction } from "express";

/**
 * Parses the server-only ADMIN_CLERK_IDS environment variable.
 * Strictly fail-closed: if unset or empty, returns an empty Set so nobody is granted admin access.
 */
export function getAdminAllowlist(): Set<string> {
  const raw = process.env.ADMIN_CLERK_IDS || "";
  const ids = raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
  return new Set(ids);
}

export function isAdminClerkId(clerkId: string | undefined | null): boolean {
  if (!clerkId) return false;
  const allowlist = getAdminAllowlist();
  if (allowlist.size === 0) return false;
  return allowlist.has(clerkId);
}

/**
 * Express middleware enforcing strict 2-person (env allowlist) admin access.
 * Must run AFTER requireUser so req.clerkId and req.user are cryptographically verified.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const clerkId = req.clerkId;

  if (!isAdminClerkId(clerkId)) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Admin privileges required",
    });
    return;
  }

  next();
}
