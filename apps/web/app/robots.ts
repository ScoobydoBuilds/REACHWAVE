import type { MetadataRoute } from "next";
import { PRODUCTION_DOMAIN } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard/", "/sign-in", "/sign-up", "/sso-callback", "/api/"],
      },
    ],
    sitemap: `${PRODUCTION_DOMAIN}/sitemap.xml`,
  };
}
