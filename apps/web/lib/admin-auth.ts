/**
 * Server-only fail-closed check against the 2-person ADMIN_CLERK_IDS allowlist.
 * Shared across Next.js request proxy/middleware and the /admin server layout.
 */
export function isAllowedAdmin(userId: string | null | undefined): boolean {
  if (!userId) return false;
  const allowed = (process.env.ADMIN_CLERK_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowed.length > 0 && allowed.includes(userId);
}
