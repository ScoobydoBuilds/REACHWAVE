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

/**
 * Checks whether a verified Clerk userId is in ADMIN_CLERK_IDS and is NOT an impersonation/actor token.
 */
export function isAdminClerkId(
  clerkId: string | undefined | null,
  options?: { isActorSession?: boolean }
): boolean {
  if (!clerkId) return false;
  if (options?.isActorSession) return false;
  const allowlist = getAdminAllowlist();
  if (allowlist.size === 0) return false;
  return allowlist.has(clerkId);
}

/**
 * Express middleware enforcing strict server-side ADMIN_CLERK_IDS allowlist access
 * and rejecting any impersonation or actor tokens.
 * Must run AFTER requireUser so req.clerkId, req.isActorSession, and req.user are verified.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.isActorSession) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Impersonation or actor tokens are not permitted for admin access",
    });
    return;
  }

  const clerkId = req.clerkId;

  if (!isAdminClerkId(clerkId, { isActorSession: req.isActorSession })) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Admin privileges required",
    });
    return;
  }

  next();
}
