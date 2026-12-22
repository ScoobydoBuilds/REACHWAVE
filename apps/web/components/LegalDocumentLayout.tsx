import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ReachwaveLogoMark } from "./ReachwaveVisuals";

import {
  BUSINESS_EMAIL,
  LEGAL_ENTITY_NAME,
  SHORT_ADDRESS,
  SITE_NAME,
} from "../lib/site";

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

export type PublicDocPageKey =
  | "privacy"
  | "terms"
  | "data-deletion"
  | "refund"
  | "contact"
  | "docs"
  | "support";

const PUBLIC_DOC_PAGES: { key: PublicDocPageKey; href: string; label: string }[] = [
  { key: "docs", href: "/docs", label: "Docs" },
  { key: "support", href: "/support", label: "Support" },
  { key: "privacy", href: "/privacy", label: "Privacy Policy" },
  { key: "terms", href: "/terms", label: "Terms of Service" },
  { key: "data-deletion", href: "/data-deletion", label: "Data Deletion" },
  { key: "refund", href: "/refund", label: "Refund Policy" },
  { key: "contact", href: "/contact", label: "Contact" },
];

const PRODUCT_RESOURCE_LINKS = [
  { href: "/features/comment-to-dm", label: "Comment to DM" },
  { href: "/features/auto-reply-bot", label: "Auto Reply Bot" },
  { href: "/features/story-reply-automation", label: "Story Reply Automation" },
  { href: "/free", label: "100% Free" },
  { href: "/manychat-alternative", label: "ManyChat Alternative" },
  { href: "/blog/how-to-auto-reply-on-instagram", label: "Auto Reply Guide" },
  { href: "/hi/instagram-par-auto-reply-kaise-kare", label: "Hindi Guide" },
] as const;

interface LegalDocumentLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  activePage: PublicDocPageKey;
  sections: LegalSection[];
}

export function LegalDocumentLayout({
  badge,
  title,
  subtitle,
  lastUpdated,
  activePage,
  sections,
}: LegalDocumentLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f6f9ff] text-black">
      {/* Top Bar */}
      <header className="border-b border-black/10 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <ReachwaveLogoMark size={34} />
            <span className="inline-flex h-8 items-center rounded-full border border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] text-black uppercase">
              REACHWAVE
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {PUBLIC_DOC_PAGES.filter((page) => page.key !== activePage).map((page) => (
              <Link
                key={page.key}
                href={page.href}
                className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black/75 transition-colors hover:border-black hover:bg-[#dceeff] hover:text-black"
              >
                {page.label}
              </Link>
            ))}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-black bg-black px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#175fd9]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Band */}
      <section className="border-b border-black/10 bg-gradient-to-br from-[#eef6ff] via-[#dceeff] to-white px-5 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-[1040px]">
          <span className="inline-flex items-center rounded-full border border-black bg-[#ffd731] px-3 py-1 text-[11px] font-extrabold tracking-[0.05em] text-black uppercase">
            {badge}
          </span>
          <h1 className="mt-4 font-[var(--font-display)] text-[clamp(44px,6vw,72px)] font-extrabold leading-[0.88] tracking-tight text-black uppercase">
            {title}
          </h1>
          <p className="mt-3 max-w-[640px] text-[15px] font-medium leading-relaxed text-black/75 sm:text-[17px]">
            {subtitle}
          </p>
          <p className="mt-4 text-xs font-bold tracking-wide text-black/50 uppercase">
            Last updated: {lastUpdated}
          </p>
        </div>
      </section>

      {/* Document Body */}
      <main className="mx-auto max-w-[1040px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:items-start">
          {/* Quick Section Jump List */}
          <aside className="rounded-[22px] border border-black/10 bg-white p-4 shadow-xs lg:sticky lg:top-6">
            <p className="px-2 text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
              On This Page
            </p>
            <nav className="mt-2 space-y-1" aria-label="Document sections">
              {sections.map((section, idx) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block rounded-xl px-2.5 py-2 text-xs font-semibold text-black/70 transition-colors hover:bg-[#dceeff] hover:text-black"
                >
                  {idx + 1}. {section.title}
                </a>
              ))}
            </nav>
          </aside>

          {/* Sections */}
          <div className="space-y-5">
            {sections.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-8 rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-7"
              >
                <h2 className="text-lg font-extrabold tracking-tight text-black sm:text-xl">
                  {idx + 1}. {section.title}
                </h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-black/75">
                  {section.content}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/10 bg-white px-5 py-7 sm:px-8">
        <div className="mx-auto max-w-[1040px] space-y-4 text-xs font-semibold text-black/60">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>
              {SITE_NAME} is operated by {LEGAL_ENTITY_NAME} &middot; {SHORT_ADDRESS} &middot;{" "}
              <a
                href={`mailto:${BUSINESS_EMAIL}`}
                className="font-bold text-black underline underline-offset-2"
              >
                {BUSINESS_EMAIL}
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {PRODUCT_RESOURCE_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className="hover:text-black">
                  {item.label}
                </Link>
              ))}
              {PUBLIC_DOC_PAGES.map((page) => (
                <Link
                  key={page.key}
                  href={page.href}
                  className={`hover:text-black ${
                    activePage === page.key ? "font-bold text-black underline underline-offset-4" : ""
                  }`}
                >
                  {page.label}
                </Link>
              ))}
              <Link href="/sign-in" className="hover:text-black">
                Sign in
              </Link>
            </div>
          </div>
          <p className="border-t border-black/10 pt-3 text-[11px] text-black/50">
            &copy; {new Date().getFullYear()} {LEGAL_ENTITY_NAME}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
