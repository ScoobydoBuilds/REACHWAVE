import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import { AppHeader } from "../components/AppHeader";
import { ReachwaveCursor } from "../components/ReachwaveCursor";
import { AgentationProvider } from "../components/dev/AgentationProvider";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "../lib/site";
import "./globals.css";
import { cn } from "@/lib/utils";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "Instagram DM automation",
    "Instagram comment to DM",
    "Reel comment automation",
    "Meta Graph API",
    "Reachwave",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: "/",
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
    <html
      lang="en"
      className={cn(barlowCondensed.variable, plusJakartaSans.variable, "font-sans")}
    >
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
