import { getSiteUrl, getSupportEmail } from "../../../lib/site";

export const dynamic = "force-static";

export function GET() {
  const siteUrl = getSiteUrl();
  const supportEmail = getSupportEmail();
  // RFC 9116 compliant security.txt (valid through late 2027)
  const expires = "2027-12-01T00:00:00.000Z";

  const body = [
    "# Reachwave Security Disclosure Policy (RFC 9116)",
    `Contact: mailto:${supportEmail}`,
    `Expires: ${expires}`,
    "Preferred-Languages: en",
    `Canonical: ${siteUrl}/.well-known/security.txt`,
    `Policy: ${siteUrl}/privacy`,
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
