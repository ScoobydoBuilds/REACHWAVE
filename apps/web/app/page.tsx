import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Suspense } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "../components/CubeFlipLabel";
import { HowItWorksShowcase } from "../components/HowItWorksShowcase";
import { ReachwaveFaq } from "../components/ReachwaveFaq";
import { ReachwaveFeaturesBento } from "../components/ReachwaveFeaturesBento";
import { ReachwaveNav } from "../components/ReachwaveNav";
import { ReachwaveBandWave } from "../components/ReachwaveBandWave";
import { ReachwaveBeforeAfter } from "../components/ReachwaveBeforeAfter";
import {
  ReachwavePricingSection,
  ReachwaveUseCases,
} from "../components/ReachwaveSaasSections";
import {
  ReachwaveSmoothScroll,
  ScrollHeroStage,
  ScrollParallax,
  ScrollReveal,
  ScrollSheet,
} from "../components/ReachwaveScrollMotion";
import TechText from "../components/TechText";
import {
  ReachwaveLogoMark,
  StickerCheck,
  StickerCommentBubble,
  StickerDmCard,
  StickerRocket,
} from "../components/ReachwaveVisuals";
import styles from "./page.module.css";

const MARQUEE_PHRASES = [
  "TURN COMMENTS INTO CONVERSATIONS",
  "YOUR INSTAGRAM, ON AUTOPILOT",
  "NEVER MISS A POTENTIAL CUSTOMER",
  "SPEND LESS TIME REPLYING",
  "FOCUS ON CREATING, NOT REPLYING",
  "EVERY COMMENT IS AN OPPORTUNITY",
];

function InstagramIcon() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <radialGradient
          id="rw-cta-ig-grad"
          cx="0.3"
          cy="1.07"
          r="1.5"
        >
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="92%" stopColor="#285aeb" />
        </radialGradient>
      </defs>
      <rect
        x="2.2"
        y="2.2"
        width="19.6"
        height="19.6"
        rx="5.6"
        stroke="url(#rw-cta-ig-grad)"
        strokeWidth="2.1"
      />
      <circle
        cx="12"
        cy="12"
        r="4.3"
        stroke="url(#rw-cta-ig-grad)"
        strokeWidth="2.1"
      />
      <circle cx="17.3" cy="6.7" r="1.35" fill="url(#rw-cta-ig-grad)" />
    </svg>
  );
}

function ConnectInstagramLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS} gap-2 px-7 py-3.5 text-[15px]!`}
    >
      <CubeFlipLabel label="Connect" />
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

function StartForFreeLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS} gap-2 px-8 py-4 text-[15px]!`}
    >
      <CubeFlipLabel label="Start for Free" />
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

export const metadata: Metadata = {
  title: {
    absolute: "ReachWave — Free Unlimited Instagram Auto DM Tool",
  },
  description:
    "Automate Instagram comments and send unlimited instant DMs for free. Built on the official Meta API with no monthly DM limits or credit card required.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "https://reachwave.site/",
    siteName: "ReachWave",
    title: "ReachWave — Free Unlimited Instagram Auto DM Tool",
    description:
      "Automate Instagram comments and send unlimited instant DMs for free. Built on the official Meta API with no monthly DM limits or credit card required.",
  },
};

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "ReachWave",
  url: "https://reachwave.site",
};

export default function HomePage() {
  return (
    <div className={styles.pageRoot}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <ReachwaveSmoothScroll />

      {/* Top Scrolling Marquee */}
      <div className={styles.marqueeStrip} aria-label="Highlights">
        <div className={styles.marqueeTrack}>
          {[0, 1].map((copy) => (
            <div key={copy} className={styles.marqueeGroup} aria-hidden={copy === 1}>
              {MARQUEE_PHRASES.map((phrase, idx) => (
                <span key={`${copy}-${idx}`} className={styles.marqueeItem}>
                  {phrase} &bull;
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 1. Navigation + 2. Hero */}
      <section className={styles.bandSky}>
        <ReachwaveNav />
        <ScrollParallax
          fromY={-16}
          toY={28}
          className="pointer-events-none absolute inset-x-0 top-[24%] z-[1] h-[200px] sm:top-[22%] sm:h-[260px] lg:h-[340px]"
        >
          <ReachwaveBandWave variant="hero" className="top-0" />
        </ScrollParallax>

        <ScrollHeroStage className={styles.heroContainer}>
          <div className="relative z-[3] inline-flex items-center justify-center gap-1.5 rounded-full border border-black bg-white/95 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.03em] text-black uppercase shadow-[0_3px_0_#000] sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[11px] sm:tracking-[0.04em]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#0e8a4e]" aria-hidden="true" />
            <span className="whitespace-nowrap">IG Comment-to-DM</span>
            <span className="text-black/35" aria-hidden="true">
              &middot;
            </span>
            <span className="whitespace-nowrap text-[#175fd9]">Official Meta API</span>
          </div>

          <div className={styles.heroStage}>
            <div className={styles.stickerHeroRocket}>
              <ScrollParallax fromY={14} toY={-28}>
                <StickerRocket />
              </ScrollParallax>
            </div>
            <div className={styles.stickerHeroComment}>
              <ScrollParallax fromY={20} toY={-36}>
                <StickerCommentBubble />
              </ScrollParallax>
            </div>
            <div className={styles.stickerHeroCheck}>
              <ScrollParallax fromY={12} toY={-20}>
                <StickerCheck />
              </ScrollParallax>
            </div>
            <div className={styles.stickerHeroDm}>
              <ScrollParallax fromY={18} toY={-28}>
                <StickerDmCard />
              </ScrollParallax>
            </div>

            <h1 className="sr-only">REACHWAVE</h1>
            <div className="relative z-[2] mx-auto h-[136px] w-full max-w-[1280px] scale-y-[1.36] sm:h-[230px] sm:scale-y-[1.3] lg:h-[285px] lg:scale-y-[1.34]">
              <TechText
                text="REACHWAVE"
                fontWeight={800}
                fontSize={250}
                letterSpacing={-0.02}
                color="#000000"
                accentColor="#175fd9"
                align="center"
                reveal="letter"
                lineStyle="dashed"
                dashLength={5}
                dashGap={3}
                strokeWidth={1.5}
                reach={180}
                softness={0.7}
                specks={4}
                selection={true}
                labels={false}
                guides={false}
                draggable={true}
                bounce={0.28}
                sweep={false}
                clickKick={true}
                intro="none"
                className={styles.displayText}
              />
            </div>
          </div>

          <p className={styles.heroLead}>
            Turn Instagram comments into conversations automatically.
          </p>
          <p className={`${styles.subhead} ${styles.heroTagline}`}>
            Set your keywords, connect your posts, and let Reachwave send the right
            DM instantly.
          </p>

          <div className="relative z-[3] mb-5 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-black bg-white px-2.5 py-1.5 text-[10px] font-bold text-black shadow-[0_3px_0_#000] sm:mb-6 sm:gap-2 sm:px-4 sm:py-2 sm:text-xs">
            <span className="rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-extrabold uppercase sm:text-[11px]">
              Comment &ldquo;LINK&rdquo;
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-black/55 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="rounded-full border border-black bg-[#55db9c] px-2 py-0.5 text-[10px] font-extrabold uppercase sm:text-[11px]">
              Instant DM + CTA (~0.3s)
            </span>
          </div>

          <div className={styles.heroCtas}>
            <Suspense
              fallback={
                <Link
                  href="/sign-up"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started" />
                </Link>
              }
            >
              <Show when="signed-out">
                <Link
                  href="/sign-up"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started" />
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started" />
                </Link>
              </Show>
            </Suspense>
          </div>

          <div className="relative z-[3] mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-black/70 sm:mt-6 sm:gap-x-5 sm:gap-y-2 sm:text-[12px]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0e8a4e]" aria-hidden="true" />
              No credit card &middot; Free to start
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#175fd9]" aria-hidden="true" />
              AES-256 encrypted Meta tokens
            </span>
            <span>Atomic No-Double-DM lock</span>
          </div>
        </ScrollHeroStage>
      </section>

      {/* 3. Interactive 3D How It Works Showcase */}
      <section id="how-it-works" className={styles.sheetBackdropSky}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ScrollParallax
            fromY={0}
            toY={24}
            className="pointer-events-none absolute inset-x-0 top-[44%] z-[1] h-[200px] sm:top-[48%] sm:h-[260px] lg:h-[340px]"
          >
            <ReachwaveBandWave variant="intro" className="top-0 opacity-70" />
          </ScrollParallax>
          <HowItWorksShowcase
            headingClassName={styles.displayText}
            ctaSlot={
              <Suspense
                fallback={
                  <Link
                    href="/sign-up"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Get Started" />
                  </Link>
                }
              >
                <Show when="signed-out">
                  <Link
                    href="/sign-up"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Get Started" />
                  </Link>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Get Started" />
                  </Link>
                </Show>
              </Suspense>
            }
          />
        </ScrollSheet>
      </section>

      {/* 4. Product Introduction — Before vs After */}
      <section id="product" className={styles.sheetBackdropWhite}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ScrollParallax
            fromY={-18}
            toY={24}
            className="pointer-events-none absolute inset-x-0 top-[52%] z-[1] h-[200px] sm:top-[54%] sm:h-[260px] lg:h-[340px]"
          >
            <ReachwaveBandWave variant="cta" className="top-0 opacity-85" />
          </ScrollParallax>
          <div className={styles.container}>
            <ScrollReveal className="relative z-[3] mb-8">
              <h2 className={`${styles.displayText} ${styles.introTitle} m-0!`}>
                YOUR IG INBOX,
                <br />
                ON AUTOPILOT.
              </h2>
            </ScrollReveal>

            <ReachwaveBeforeAfter />
          </div>
        </ScrollSheet>
      </section>

      {/* 5. Features */}
      <section id="features" className={styles.sheetBackdropSky}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ScrollParallax
            fromY={-18}
            toY={24}
            className="pointer-events-none absolute inset-x-0 top-[54%] z-[1] h-[200px] sm:top-[50%] sm:h-[260px] lg:h-[340px]"
          >
            <ReachwaveBandWave variant="features" className="top-0 opacity-85" />
          </ScrollParallax>
          <div className={styles.container}>
            <ScrollReveal className={styles.featuresHeader}>
              <h2 className={`${styles.displayText} ${styles.featuresTitle}`}>
                BUILT FOR
                <br />
                REAL CREATORS.
              </h2>
            </ScrollReveal>

            <ReachwaveFeaturesBento />
          </div>
        </ScrollSheet>
      </section>

      {/* 5b. Use Cases & Built-in Safeguards */}
      <section id="use-cases" className={styles.sheetBackdropWhite}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ReachwaveUseCases headingClassName={styles.displayText} />
        </ScrollSheet>
      </section>

      {/* 5c. Starter Plan Pricing */}
      <section id="pricing" className={styles.sheetBackdropSky}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ReachwavePricingSection
            headingClassName={styles.displayText}
            ctaSlot={
              <Suspense fallback={<StartForFreeLink href="/sign-up" />}>
                <Show when="signed-out">
                  <StartForFreeLink href="/sign-up" />
                </Show>
                <Show when="signed-in">
                  <StartForFreeLink href="/dashboard" />
                </Show>
              </Suspense>
            }
          />
        </ScrollSheet>
      </section>

      {/* 6. CTA */}
      <section className={styles.sheetBackdropWhite}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ScrollParallax
            fromY={-16}
            toY={22}
            className="pointer-events-none absolute inset-x-0 top-[6%] z-[1] h-[200px] sm:top-[10%] sm:h-[260px] lg:h-[340px]"
          >
            <ReachwaveBandWave variant="how" className="top-0" />
          </ScrollParallax>
          <div className={styles.ctaContainer}>
            <ScrollReveal className={styles.ctaStage}>
              <div className={styles.ctaStickerLeft}>
                <ScrollParallax fromY={16} toY={-24}>
                  <StickerRocket />
                </ScrollParallax>
              </div>
              <div className={styles.ctaStickerRight}>
                <ScrollParallax fromY={22} toY={-30}>
                  <StickerCheck />
                </ScrollParallax>
              </div>
              <h2 className={`${styles.displayText} ${styles.ctaTitle}`}>
                STOP REPLYING
                <br />
                MANUALLY.
              </h2>
            </ScrollReveal>

            <ScrollReveal
              delay={0.1}
              className="relative z-[3] mt-6 w-full max-w-[660px]"
            >
              <div className="w-full rounded-[28px] border border-black bg-white p-7 text-left shadow-[0_14px_34px_rgba(0,0,0,0.08)] sm:p-10">
                <div className="flex items-center gap-3.5">
                  <InstagramIcon />
                  <span className="text-[28px] font-extrabold tracking-[-0.02em] text-black sm:text-[34px]">
                    Instagram
                  </span>
                </div>

                <p className="mt-4 max-w-[540px] text-[17px] leading-[1.48] font-medium tracking-[-0.01em] text-black/85 sm:text-[19px]">
                  Connect your Instagram account, set your first keyword rule, and turn
                  every comment section into an always-on DM funnel.
                </p>

                <div className="mt-8">
                  <Suspense fallback={<ConnectInstagramLink href="/sign-in" />}>
                    <Show when="signed-out">
                      <ConnectInstagramLink href="/sign-in" />
                    </Show>
                    <Show when="signed-in">
                      <ConnectInstagramLink href="/dashboard" />
                    </Show>
                  </Suspense>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </ScrollSheet>
      </section>

      {/* 7. FAQ + Footer */}
      <section id="faq" className={styles.sheetBackdropSky}>
        <ScrollSheet className={`${styles.bandSheet} ${styles.bandGray}`}>
          <ScrollParallax
            fromY={-14}
            toY={20}
            className="pointer-events-none absolute inset-x-0 top-32 z-[1] h-[180px] sm:top-8 sm:h-[260px] lg:h-[340px]"
          >
            <ReachwaveBandWave variant="intro" className="top-0 opacity-35 sm:opacity-90" />
          </ScrollParallax>
          <div className={styles.container}>
            <div className="relative z-[3] grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
              <ScrollReveal className="flex flex-col items-start text-left">
                <h2
                  className={`${styles.displayText} text-[clamp(52px,8vw,108px)] leading-[0.82]`}
                >
                  GOT QUESTIONS?
                  <br />
                  WE&rsquo;VE GOT ANSWERS.
                </h2>

                <p className="mt-5 max-w-[420px] text-[16px] font-medium leading-[1.48] tracking-[-0.01em] text-black/85 sm:text-[18px]">
                  Everything creators ask before connecting their Instagram
                  account and automating comment replies.
                </p>

                <ScrollParallax fromY={18} toY={-22} className="mt-6 hidden -rotate-6 lg:block">
                  <StickerCommentBubble />
                </ScrollParallax>
              </ScrollReveal>

              <ReachwaveFaq />
            </div>
          </div>

          <footer className={styles.footer}>
            <div className={styles.footerInner}>
              <ScrollReveal className="flex flex-col items-center py-16 text-center sm:py-24">
                <h2
                  className={`${styles.displayText} text-[clamp(44px,7.2vw,96px)] leading-[0.84]`}
                >
                  LET REACHWAVE HANDLE IT.
                </h2>
                <p className="mt-4 text-[16px] font-medium tracking-[-0.01em] text-black/65 sm:text-[18px]">
                  Free to start &middot; Ready in 60 seconds.
                </p>

                <div className="mt-8">
                  <Suspense fallback={<StartForFreeLink href="/sign-up" />}>
                    <Show when="signed-out">
                      <StartForFreeLink href="/sign-up" />
                    </Show>
                    <Show when="signed-in">
                      <StartForFreeLink href="/dashboard" />
                    </Show>
                  </Suspense>
                </div>
              </ScrollReveal>

              <div className="grid grid-cols-1 gap-8 pb-8 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto] lg:items-start">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
                    Product / Resources
                  </p>
                  <nav
                    className="mt-3 flex flex-col gap-2.5 text-[13px] font-semibold text-black/70"
                    aria-label="Product and Resources Navigation"
                  >
                    <Link
                      href="/features/comment-to-dm"
                      className="transition-colors hover:text-black"
                    >
                      Comment to DM Automation
                    </Link>
                    <Link
                      href="/features/auto-reply-bot"
                      className="transition-colors hover:text-black"
                    >
                      Auto Reply Bot
                    </Link>
                    <Link
                      href="/features/story-reply-automation"
                      className="transition-colors hover:text-black"
                    >
                      Story Reply Automation
                    </Link>
                    <Link href="/free" className="transition-colors hover:text-black">
                      100% Free Unlimited Plan
                    </Link>
                    <Link
                      href="/manychat-alternative"
                      className="transition-colors hover:text-black"
                    >
                      ManyChat Alternative
                    </Link>
                    <Link
                      href="/blog/how-to-auto-reply-on-instagram"
                      className="transition-colors hover:text-black"
                    >
                      Auto Reply Guide (2026)
                    </Link>
                    <Link
                      href="/hi/instagram-par-auto-reply-kaise-kare"
                      className="transition-colors hover:text-black"
                    >
                      Hindi / Hinglish Guide
                    </Link>
                    <Link href="/docs" className="transition-colors hover:text-black">
                      Documentation
                    </Link>
                    <Link href="/support" className="transition-colors hover:text-black">
                      Support
                    </Link>
                  </nav>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
                    Explore
                  </p>
                  <nav
                    className="mt-3 flex flex-col gap-2.5 text-[13px] font-semibold text-black/70"
                    aria-label="Explore Navigation"
                  >
                    <a href="#how-it-works" className="transition-colors hover:text-black">
                      How it works
                    </a>
                    <a href="#product" className="transition-colors hover:text-black">
                      Product
                    </a>
                    <a href="#features" className="transition-colors hover:text-black">
                      Features
                    </a>
                    <a href="#use-cases" className="transition-colors hover:text-black">
                      Use Cases
                    </a>
                    <a href="#faq" className="transition-colors hover:text-black">
                      FAQ
                    </a>
                  </nav>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-black/45 uppercase">
                    Legal &amp; Contact
                  </p>
                  <nav
                    className="mt-3 flex flex-col gap-2.5 text-[13px] font-semibold text-black/70"
                    aria-label="Legal Navigation"
                  >
                    <Link href="/privacy" className="transition-colors hover:text-black">
                      Privacy Policy
                    </Link>
                    <Link href="/terms" className="transition-colors hover:text-black">
                      Terms of Service
                    </Link>
                    <Link href="/data-deletion" className="transition-colors hover:text-black">
                      Data Deletion
                    </Link>
                    <Link href="/refund" className="transition-colors hover:text-black">
                      Refund Policy
                    </Link>
                    <Link href="/contact" className="transition-colors hover:text-black">
                      Contact
                    </Link>
                  </nav>
                </div>

                <Link href="/" className={styles.brandGroup}>
                  <ReachwaveLogoMark size={32} />
                  <span className={styles.brandPill}>REACHWAVE</span>
                </Link>
              </div>

              <div className="space-y-1.5 border-t border-black/15 pt-6">
                <p className="text-[13px] font-medium text-black/70">
                  ReachWave is operated by VEKKTOR &middot; Jabalpur, Madhya Pradesh 482008 &middot;{" "}
                  <a
                    href="mailto:shuklaajay774@gmail.com"
                    className="font-semibold text-black underline underline-offset-2"
                  >
                    shuklaajay774@gmail.com
                  </a>
                </p>
                <p className="text-[12px] font-medium text-black/55">
                  &copy; {new Date().getFullYear()} VEKKTOR. All rights reserved.
                </p>
              </div>
            </div>
          </footer>
        </ScrollSheet>
      </section>
    </div>
  );
}
