import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import { AppHeader } from "../components/AppHeader";
import { ReachwaveCursor } from "../components/ReachwaveCursor";
import { AgentationProvider } from "../components/dev/AgentationProvider";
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
  title: "Reachwave — Instagram Comment-to-DM Automation",
  description:
    "Turn Instagram comments into instant automated DMs with keyword matching, post targeting, and official Meta delivery.",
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
