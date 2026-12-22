import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { AppHeader } from "../components/AppHeader";
import { ReachwaveCursor } from "../components/ReachwaveCursor";
import { AgentationProvider } from "../components/dev/AgentationProvider";
import { PRODUCTION_DOMAIN, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "../lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(PRODUCTION_DOMAIN),
  title: {
    default: SITE_TITLE,
    template: "%s | ReachWave",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Instagram DM automation",
    "Instagram comment to DM",
    "Reel comment automation",
    "Meta Graph API",
    "ReachWave",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="font-sans">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        <ClerkProvider>
          <ReachwaveCursor />
          <AppHeader />
          {children}
          <AgentationProvider />
        </ClerkProvider>
      </body>
    </html>
  );
}
