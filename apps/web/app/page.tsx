import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Suspense } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "../components/CubeFlipLabel";
import { HowItWorksShowcase } from "../components/HowItWorksShowcase";
import { ReachwaveFaq } from "../components/ReachwaveFaq";
import { ReachwaveFeaturesBento } from "../components/ReachwaveFeaturesBento";
import { ReachwaveNav } from "../components/ReachwaveNav";
import { ReachwaveBandWave } from "../components/ReachwaveBandWave";
import { ReachwaveLivePreview } from "../components/ReachwaveLivePreview";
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
  "AUTO-REPLY TO EVERY INSTAGRAM COMMENT",
  "COMMENT → KEYWORD MATCH → INSTANT DM",
  "NO FACEBOOK PAGE REQUIRED",
  "OFFICIAL META WEBHOOK DELIVERY",
  "BUILT FOR CREATORS & BRANDS",
];

export default function HomePage() {
  return (
    <div className={styles.pageRoot}>
      {/* Top Scrolling Marquee */}
      <div className={styles.marqueeStrip} aria-label="Highlights">
        <div className={styles.marqueeTrack}>
          {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map((phrase, idx) => (
            <span key={idx} className={styles.marqueeItem}>
              {phrase} &bull;
            </span>
          ))}
        </div>
      </div>

      {/* 1. Navigation + 2. Hero */}
      <section className={styles.bandSky}>
        <ReachwaveNav />
        <ReachwaveBandWave variant="hero" className="top-[24%] sm:top-[22%]" />

        <div className={styles.heroContainer}>
          <div className={styles.heroStage}>
            <StickerRocket className={styles.stickerHeroRocket} />
            <StickerCommentBubble className={styles.stickerHeroComment} />
            <StickerCheck className={styles.stickerHeroCheck} />
            <StickerDmCard className={styles.stickerHeroDm} />

            <h1 className="sr-only">REACHWAVE</h1>
            <div className="relative z-[2] mx-auto h-[168px] w-full max-w-[1280px] scale-y-[1.26] sm:h-[230px] sm:scale-y-[1.3] lg:h-[285px] lg:scale-y-[1.34]">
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

          <p className={styles.heroLead}>Turn comments into conversations.</p>
          <p className={`${styles.subhead} ${styles.heroTagline}`}>
            Reachwave automatically matches Instagram comments with your keywords
            and sends instant DMs, so you can focus on creating.
          </p>

          <div className={styles.heroCtas}>
            <Suspense
              fallback={
                <Link
                  href="/sign-up"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started Free" />
                </Link>
              }
            >
              <Show when="signed-out">
                <Link
                  href="/sign-up"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started Free" />
                </Link>
                <Link
                  href="/sign-in"
                  className={`${styles.heroSecondaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Login" />
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Open Dashboard" />
                </Link>
              </Show>
            </Suspense>
            <a
              href="#how-it-works"
              className={`${styles.heroSecondaryBtn} ${CUBE_TRIGGER_CLASS}`}
            >
              <CubeFlipLabel label="See How It Works" />
            </a>
          </div>
        </div>
      </section>

      {/* 3. Product Introduction */}
      <section id="product" className={styles.sheetBackdropSky}>
        <div className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ReachwaveBandWave variant="intro" className="top-[18%] sm:top-[20%]" />
          <div className={styles.container}>
            <div className={styles.introGrid}>
              <div>
                <h2 className={`${styles.displayText} ${styles.introTitle}`}>
                  YOUR IG INBOX,
                  <br />
                  ON AUTOPILOT.
                </h2>
                <p className={styles.introBody}>
                  Stop pasting the same link into dozens of DMs after a Reel takes off.
                  Connect your Instagram Professional account once, define your trigger
                  words, and let Reachwave deliver links, offers, and replies in under a
                  second.
                </p>
                <div className={styles.introTags}>
                  <span className={`${styles.stickerChip} ${styles.chipMint}`}>
                    One DM per comment lock
                  </span>
                  <span className={`${styles.stickerChip} ${styles.chipLavender}`}>
                    Meta Official Graph API
                  </span>
                  <span className={`${styles.stickerChip} ${styles.chipSunburst}`}>
                    Cooldown &amp; self-comment safe
                  </span>
                </div>
              </div>

              <ReachwaveLivePreview />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive 3D How It Works Showcase */}
      <section id="how-it-works" className={styles.sheetBackdropWhite}>
        <div className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ReachwaveBandWave variant="cta" className="top-[14%] opacity-85 sm:top-[18%]" />
          <div className="relative z-[2] mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:py-24">
            <div className="flex flex-col items-start text-left">
              <h2 className={`${styles.displayText} text-[clamp(52px,8vw,112px)] leading-[0.82]`}>
                FROM COMMENT
                <br />
                TO CONVERSATION.
              </h2>

              <p className="mt-5 max-w-[460px] text-[17px] font-medium leading-[1.45] tracking-[-0.01em] text-black/85 sm:text-[19px]">
                Reachwave watches your Instagram comments in real time, matches
                your keywords, and delivers private DMs automatically.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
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
            </div>

            <HowItWorksShowcase />
          </div>
        </div>
      </section>

      {/* 5. Features */}
      <section id="features" className={styles.sheetBackdropSky}>
        <div className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ReachwaveBandWave variant="features" className="top-[54%] opacity-85 sm:top-[50%]" />
          <div className={styles.container}>
            <div className={styles.featuresHeader}>
              <h2 className={`${styles.displayText} ${styles.featuresTitle}`}>
                BUILT FOR
                <br />
                REAL CREATORS.
              </h2>
            </div>

            <ReachwaveFeaturesBento />
          </div>
        </div>
      </section>

      {/* 6. CTA */}
      <section className={styles.sheetBackdropWhite}>
        <div className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ReachwaveBandWave variant="how" className="top-[6%] sm:top-[10%]" />
          <div className={styles.ctaContainer}>
            <div className={styles.ctaStage}>
              <StickerRocket className={styles.ctaStickerLeft} />
              <StickerCheck className={styles.ctaStickerRight} />
              <h2 className={`${styles.displayText} ${styles.ctaTitle}`}>
                STOP REPLYING
                <br />
                MANUALLY.
              </h2>
            </div>

            <p className={`${styles.subhead} ${styles.ctaSub}`}>
              Connect your Instagram account, set your first keyword rule, and turn
              every comment section into an always-on DM funnel.
            </p>

            <div className={styles.heroCtas}>
              <Suspense
                fallback={
                  <Link
                    href="/sign-up"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Get Started Now" />
                  </Link>
                }
              >
                <Show when="signed-out">
                  <Link
                    href="/sign-up"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Get Started Now" />
                  </Link>
                  <Link
                    href="/sign-in"
                    className={`${styles.heroSecondaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Login" />
                  </Link>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard"
                    className={`${styles.heroPrimaryBtn} ${CUBE_TRIGGER_CLASS}`}
                  >
                    <CubeFlipLabel label="Go to Dashboard" />
                  </Link>
                </Show>
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ + Footer */}
      <section id="faq" className={styles.sheetBackdropSky}>
        <div className={`${styles.bandSheet} ${styles.bandGray}`}>
          <ReachwaveBandWave variant="intro" className="top-4 opacity-90 sm:top-8" />
          <div className={styles.container}>
            <div className="relative z-[3] grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
              <div className="flex flex-col items-start text-left">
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

                <div className="mt-6 hidden -rotate-6 lg:block">
                  <StickerCommentBubble />
                </div>
              </div>

              <ReachwaveFaq />
            </div>
          </div>

          <footer className={styles.footer}>
            <div className={styles.footerInner}>
              <Link href="/" className={styles.brandGroup}>
                <ReachwaveLogoMark size={32} />
                <span className={styles.brandPill}>REACHWAVE</span>
              </Link>

              <p className={styles.footerMeta}>
                &copy; {new Date().getFullYear()} Reachwave. Built for Instagram creators.
              </p>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
