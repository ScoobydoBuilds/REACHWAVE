import "server-only";

export interface AdminSessionClaimsCheck {
  actor?: unknown;
  agent?: unknown;
  sessionClaims?: Record<string, unknown> | null;
}

/**
 * Returns true if the Clerk session carries any impersonation / actor / delegated-agent claim.
 */
export function isImpersonatedClerkSession(session?: AdminSessionClaimsCheck | null): boolean {
  if (!session) return false;
  if (session.actor || session.agent) return true;
  if (session.sessionClaims && typeof session.sessionClaims === "object" && session.sessionClaims.act) {
    return true;
  }
  return false;
}

/**
 * Server-only fail-closed check against the ADMIN_CLERK_IDS allowlist.
 * Rejects missing/non-matching Clerk IDs and any impersonation/actor tokens.
 */
export function isAllowedAdmin(
  userId: string | null | undefined,
  session?: AdminSessionClaimsCheck | null
): boolean {
  if (!userId) return false;
  if (isImpersonatedClerkSession(session)) return false;

  const allowed = (process.env.ADMIN_CLERK_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowed.length > 0 && allowed.includes(userId);
}

/**
 * Resolves the secret admin path slug from ADMIN_SECRET_PATH.
 * Strictly fail-closed: returns null when unset, empty, "admin", or "ops-console".
 */
export function getAdminSecretPath(): string | null {
  const raw = (process.env.ADMIN_SECRET_PATH || "").trim().replace(/^\/+|\/+$/g, "");
  if (!raw || raw.toLowerCase() === "admin" || raw.toLowerCase() === "ops-console") {
    return null;
  }
  return raw;
}
