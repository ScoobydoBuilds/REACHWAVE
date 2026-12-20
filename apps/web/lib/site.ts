export const SITE_NAME = "ReachWave";

export const LEGAL_ENTITY_NAME = "VEKKTOR";
export const BUSINESS_TYPE = "Micro Enterprise (Services)";
export const UDYAM_REGISTRATION_NO = "UDYAM-MP-24-0116820";
export const REGISTERED_ADDRESS =
  "HN. 1842/29, Ajay Shukla, Shail Vihar, Rampur, Chappar, Jabalpur, Madhya Pradesh 482008, India";
export const SHORT_ADDRESS = "Jabalpur, Madhya Pradesh 482008";
export const BUSINESS_EMAIL = "shuklaajay774@gmail.com";
export const BUSINESS_PHONE = "+91 7566115731";
export const PRODUCTION_DOMAIN = "https://reachwave.site";

export const SITE_TITLE = "ReachWave — Instagram Comment-to-DM Automation (by VEKKTOR)";

export const SITE_DESCRIPTION =
  "ReachWave, operated by VEKKTOR, turns Instagram comments into instant automated DMs with keyword matching, post targeting, and official Meta Graph API delivery.";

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
  return getPublicSupportEmail() || BUSINESS_EMAIL;
}
