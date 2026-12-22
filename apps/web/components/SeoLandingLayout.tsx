import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  BUSINESS_EMAIL,
  LEGAL_ENTITY_NAME,
  SHORT_ADDRESS,
  SITE_NAME,
} from "../lib/site";
import { ReachwaveLogoMark } from "./ReachwaveVisuals";
import { SeoFaqAccordion, type SeoFaqItem } from "./SeoFaqAccordion";

export interface SeoLandingLayoutProps {
  badge: string;
  h1: string;
  subtitle: string;
  primaryCtaLabel?: string;
  children: ReactNode;
  faqs: SeoFaqItem[];
  ctaHeadline: string;
  ctaSubtext: string;
}

export function SeoLandingLayout({
  badge,
  h1,
  subtitle,
  primaryCtaLabel = "Start Free on ReachWave",
  children,
  faqs,
  ctaHeadline,
  ctaSubtext,
}: SeoLandingLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f6f9ff] text-black">
      {/* Top Navigation */}
      <header className="border-b border-black/10 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <ReachwaveLogoMark size={34} />
            <span className="inline-flex h-8 items-center rounded-full border border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] text-black uppercase">
              REACHWAVE
            </span>
          </Link>

          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label="Primary Page Navigation"
          >
            <Link
              href="/features/comment-to-dm"
              className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black/75 transition-colors hover:border-black hover:bg-[#dceeff] hover:text-black"
            >
              Comment to DM
            </Link>
            <Link
              href="/free"
              className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black/75 transition-colors hover:border-black hover:bg-[#dceeff] hover:text-black"
            >
              100% Free
            </Link>
            <Link
              href="/manychat-alternative"
              className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black/75 transition-colors hover:border-black hover:bg-[#dceeff] hover:text-black"
            >
              ManyChat Alternative
            </Link>
            <Link
              href="/docs"
              className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black/75 transition-colors hover:border-black hover:bg-[#dceeff] hover:text-black"
            >
              Docs
            </Link>
            <Link
              href="/sign-in"
              className="rounded-full border border-black bg-white px-3.5 py-1.5 text-xs font-bold text-black transition-colors hover:bg-[#dceeff]"
            >
              Login
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-1.5 rounded-full border border-black bg-black px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#175fd9]"
            >
              Get Started Free
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Band */}
      <section className="border-b border-black/10 bg-gradient-to-br from-[#eef6ff] via-[#dceeff] to-white px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1080px]">
          <span className="inline-flex items-center rounded-full border border-black bg-[#ffd731] px-3.5 py-1 text-[11px] font-extrabold tracking-[0.05em] text-black uppercase shadow-[0_2px_0_#000]">
            {badge}
          </span>
          <h1 className="mt-5 max-w-[18ch] font-[var(--font-display)] text-[clamp(44px,6.2vw,76px)] font-extrabold leading-[0.88] tracking-tight text-black uppercase">
            {h1}
          </h1>
          <p className="mt-4 max-w-[660px] text-[16px] font-medium leading-relaxed text-black/75 sm:text-[18px]">
            {subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-black bg-black px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_4px_0_#ffd731] transition-transform hover:-translate-y-0.5 hover:bg-[#175fd9]"
            >
              {primaryCtaLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-black bg-white px-6 py-3.5 text-sm font-bold text-black transition-colors hover:bg-[#dceeff]"
            >
              Read Setup Docs
            </Link>
          </div>
          <p className="mt-4 text-xs font-semibold text-black/55">
            100% Free &middot; Unlimited DMs &amp; Triggers &middot; Official Meta Graph API &middot;
            No Credit Card Required
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-[1080px] space-y-12 px-5 py-12 sm:px-8 sm:py-16">
        {children}

        {/* FAQ Section */}
        <section aria-labelledby="faq-heading" className="space-y-5">
          <div>
            <span className="inline-flex items-center rounded-full border border-black bg-white px-3 py-1 text-[11px] font-extrabold tracking-wider text-black uppercase">
              Frequently Asked Questions
            </span>
            <h2
              id="faq-heading"
              className="mt-3 text-2xl font-extrabold tracking-tight text-black sm:text-3xl"
            >
              Common Questions
            </h2>
          </div>
          <SeoFaqAccordion items={faqs} />
        </section>

        {/* Bottom CTA Card */}
        <section className="rounded-[28px] border-[1.5px] border-black bg-[#dceeff] p-8 text-center shadow-[0_6px_0_#000] sm:p-12">
          <h2 className="font-[var(--font-display)] text-[clamp(34px,5vw,56px)] font-extrabold leading-[0.9] tracking-tight text-black uppercase">
            {ctaHeadline}
          </h2>
          <p className="mx-auto mt-3 max-w-[540px] text-sm font-medium leading-relaxed text-black/75 sm:text-base">
            {ctaSubtext}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-black bg-black px-8 py-4 text-sm font-extrabold text-white transition-colors hover:bg-[#175fd9]"
            >
              Create Free Account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center rounded-full border-[1.5px] border-black bg-white px-6 py-4 text-sm font-bold text-black transition-colors hover:bg-[#ffd731]"
            >
              Sign in to Dashboard
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/15 bg-white px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-[1080px] space-y-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
                Product / Resources
              </p>
              <nav
                className="mt-3 flex flex-col gap-2 text-xs font-semibold text-black/70"
                aria-label="Product and Resources"
              >
                <Link href="/features/comment-to-dm" className="hover:text-black">
                  Comment to DM Automation
                </Link>
                <Link href="/features/auto-reply-bot" className="hover:text-black">
                  Auto Reply Bot
                </Link>
                <Link href="/features/story-reply-automation" className="hover:text-black">
                  Story Reply Automation
                </Link>
                <Link href="/free" className="hover:text-black">
                  100% Free Unlimited Plan
                </Link>
                <Link href="/manychat-alternative" className="hover:text-black">
                  ManyChat Alternative
                </Link>
                <Link
                  href="/blog/how-to-auto-reply-on-instagram"
                  className="hover:text-black"
                >
                  Auto Reply Guide (2026)
                </Link>
                <Link
                  href="/hi/instagram-par-auto-reply-kaise-kare"
                  className="hover:text-black"
                >
                  Hindi / Hinglish Guide
                </Link>
                <Link href="/docs" className="hover:text-black">
                  Documentation
                </Link>
                <Link href="/support" className="hover:text-black">
                  Support
                </Link>
              </nav>
            </div>

            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
                Legal &amp; Trust
              </p>
              <nav
                className="mt-3 flex flex-col gap-2 text-xs font-semibold text-black/70"
                aria-label="Legal Links"
              >
                <Link href="/privacy" className="hover:text-black">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="hover:text-black">
                  Terms of Service
                </Link>
                <Link href="/data-deletion" className="hover:text-black">
                  Data Deletion
                </Link>
                <Link href="/refund" className="hover:text-black">
                  Refund Policy
                </Link>
                <Link href="/contact" className="hover:text-black">
                  Contact
                </Link>
              </nav>
            </div>

            <div>
              <Link href="/" className="inline-flex items-center gap-2.5">
                <ReachwaveLogoMark size={30} />
                <span className="inline-flex h-7 items-center rounded-full border border-black bg-white px-2.5 text-[11px] font-extrabold tracking-[0.04em] text-black uppercase">
                  REACHWAVE
                </span>
              </Link>
              <p className="mt-3 text-xs font-medium leading-relaxed text-black/65">
                {SITE_NAME} is operated by {LEGAL_ENTITY_NAME} &middot; {SHORT_ADDRESS} &middot;{" "}
                <a
                  href={`mailto:${BUSINESS_EMAIL}`}
                  className="font-bold text-black underline underline-offset-2"
                >
                  {BUSINESS_EMAIL}
                </a>
              </p>
            </div>
          </div>

          <p className="border-t border-black/10 pt-4 text-[11px] font-semibold text-black/50">
            &copy; {new Date().getFullYear()} {LEGAL_ENTITY_NAME}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
