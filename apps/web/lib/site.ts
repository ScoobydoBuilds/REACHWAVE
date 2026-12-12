export const SITE_NAME = "Reachwave";

export const SITE_TITLE = "Reachwave — Instagram Comment-to-DM Automation";

export const SITE_DESCRIPTION =
  "Turn Instagram comments into instant automated DMs with keyword matching, post targeting, and official Meta delivery.";

function normalizeSiteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical origin used for Next.js metadataBase, sitemap URLs,
 * and robots.txt without requiring a hardcoded production domain.
 */
export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL;

  return configured ? normalizeSiteUrl(configured) : "http://localhost:3000";
}

export function getPublicSupportEmail(): string | null {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  return email ? email : null;
}

export function getSupportEmail(): string {
  return getPublicSupportEmail() || "support@reachwave.in";
}
