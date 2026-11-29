import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Suspense } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "../components/CubeFlipLabel";
import { ReachwaveNav } from "../components/ReachwaveNav";
import { ReachwaveBandWave } from "../components/ReachwaveBandWave";
import { ReachwaveLivePreview } from "../components/ReachwaveLivePreview";
import TechText from "../components/TechText";
import {
  ReachwaveLogoMark,
  StickerCheck,
  StickerCommentBubble,
  StickerDmCard,
  StickerKeywordTag,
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
          <span className={styles.eyebrowPill}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Instagram Comment-to-DM Automation
          </span>

          <div className={styles.heroStage}>
            <StickerRocket className={styles.stickerHeroRocket} />
            <StickerCommentBubble className={styles.stickerHeroComment} />
            <StickerCheck className={styles.stickerHeroCheck} />
            <StickerDmCard className={styles.stickerHeroDm} />

            <h1 className="sr-only">REACHWAVE</h1>
            <div className="relative z-[2] mx-auto h-[126px] w-full max-w-[1040px] sm:h-[180px] lg:h-[230px]">
              <TechText
                text="REACHWAVE"
                fontWeight={800}
                fontSize={185}
                letterSpacing={-0.015}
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
                <span className={styles.eyebrowPill}>Meet Reachwave</span>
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

      {/* 4. How It Works */}
      <section id="how-it-works" className={styles.sheetBackdropWhite}>
        <div className={`${styles.bandSheet} ${styles.bandGray}`}>
          <ReachwaveBandWave variant="how" className="top-3 sm:top-6" />
          <div className={styles.container}>
            <div className={styles.howHeader}>
              <StickerCheck className={styles.howStickerLeft} />
              <h2 className={`${styles.displayText} ${styles.howTitle}`}>
                COMMENT &rarr;
                <br />
                MATCH &rarr; DM.
              </h2>
            </div>

            <div className={styles.stepsGrid}>
              <article className={`${styles.stepCard} ${styles.stepCardOne}`}>
                <div className={styles.stepTop}>
                  <span className={`${styles.stepNumPill} ${styles.chipSunburst}`}>
                    Step 01
                  </span>
                  <StickerCommentBubble />
                </div>
                <div>
                  <h3 className={styles.stepHeading}>Comment</h3>
                  <p className={styles.stepDesc}>
                    A follower drops a comment on your Instagram Post or Reel. Meta
                    sends the real-time webhook straight to Reachwave.
                  </p>
                </div>
                <div className={styles.stepExample}>
                  &ldquo;What&rsquo;s the price for this?&rdquo;
                </div>
              </article>

              <article className={`${styles.stepCard} ${styles.stepCardTwo}`}>
                <div className={styles.stepTop}>
                  <span className={`${styles.stepNumPill} ${styles.chipMint}`}>
                    Step 02
                  </span>
                  <StickerKeywordTag />
                </div>
                <div>
                  <h3 className={styles.stepHeading}>Keyword Match</h3>
                  <p className={styles.stepDesc}>
                    Our deterministic rule engine checks your exact words, excluded
                    phrases, post targets, and user cooldowns in milliseconds.
                  </p>
                </div>
                <div className={styles.stepExample}>
                  Rule &ldquo;Pricing&rdquo; &bull; Match: CONTAINS_WORD
                </div>
              </article>

              <article className={`${styles.stepCard} ${styles.stepCardThree}`}>
                <div className={styles.stepTop}>
                  <span className={`${styles.stepNumPill} ${styles.chipLavender}`}>
                    Step 03
                  </span>
                  <StickerDmCard />
                </div>
                <div>
                  <h3 className={styles.stepHeading}>Automated DM</h3>
                  <p className={styles.stepDesc}>
                    Reachwave acquires an atomic reply lock and dispatches your
                    custom private DM directly into the commenter&rsquo;s inbox.
                  </p>
                </div>
                <div className={styles.stepExample}>
                  Private Reply Sent &bull; Zero Duplicates
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Features */}
      <section id="features" className={styles.sheetBackdropGray}>
        <div className={`${styles.bandSheet} ${styles.bandWhite}`}>
          <ReachwaveBandWave variant="features" className="top-[24%] sm:top-[26%]" />
          <div className={styles.container}>
            <div className={styles.featuresHeader}>
              <h2 className={`${styles.displayText} ${styles.featuresTitle}`}>
                BUILT FOR
                <br />
                REAL CREATORS.
              </h2>
              <p className={styles.featuresLead}>
                Everything you need to turn engagement into conversions without
                feeling like a spam bot.
              </p>
            </div>

            <div className={styles.featuresGrid}>
              <article className={`${styles.featureCard} ${styles.featureLavender}`}>
                <div>
                  <div className={styles.featureStickerRow}>
                    <span className={styles.featureChip}>EXACT</span>
                    <span className={styles.featureChip}>CONTAINS WORD</span>
                    <span className={styles.featureChip}>EXCLUDE LIST</span>
                  </div>
                </div>
                <div>
                  <h3 className={styles.featureHeading}>Keyword Matching</h3>
                  <p className={styles.featureDesc}>
                    Trigger on exact phrases, whole words, substrings, or every
                    comment. Add exclude keywords so unwanted words never fire a DM.
                  </p>
                </div>
              </article>

              <article className={`${styles.featureCard} ${styles.featureSky}`}>
                <div>
                  <div className={styles.featureStickerRow}>
                    <span className={styles.featureChip}>1 DM / COMMENT</span>
                    <span className={styles.featureChip}>COOLDOWNS</span>
                    <span className={styles.featureChip}>INSTANT</span>
                  </div>
                </div>
                <div>
                  <h3 className={styles.featureHeading}>Automated DMs</h3>
                  <p className={styles.featureDesc}>
                    Deliver rich link messages via Meta&rsquo;s official private reply
                    endpoint. Per-user cooldowns and atomic locks prevent double DMs.
                  </p>
                </div>
              </article>

              <article className={`${styles.featureCard} ${styles.featureWhite}`}>
                <div>
                  <div className={styles.featureStickerRow}>
                    <span className={`${styles.featureChip} ${styles.chipSunburst}`}>
                      ALL POSTS
                    </span>
                    <span className={`${styles.featureChip} ${styles.chipMint}`}>
                      SPECIFIC REELS
                    </span>
                    <span className={styles.featureChip}>PRIORITY</span>
                  </div>
                </div>
                <div>
                  <h3 className={styles.featureHeading}>Post Targeting</h3>
                  <p className={styles.featureDesc}>
                    Run global rules across your entire profile or pin tailored DM
                    flows to specific viral Reels and launch posts with priority
                    scoring.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final CTA + Footer */}
      <section className={styles.sheetBackdropWhite}>
        <div className={`${styles.bandSheet} ${styles.bandSky}`}>
          <ReachwaveBandWave variant="cta" className="top-[6%] sm:top-[10%]" />
          <div className={styles.ctaContainer}>
            <span className={styles.eyebrowPill}>Ready in 60 seconds</span>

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

          <footer className={styles.footer}>
            <div className={styles.footerInner}>
              <Link href="/" className={styles.brandGroup}>
                <ReachwaveLogoMark size={32} />
                <span className={styles.brandPill}>REACHWAVE</span>
              </Link>

              <div className={styles.footerLinks}>
                <a
                  href="#product"
                  className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Product" />
                </a>
                <a
                  href="#how-it-works"
                  className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="How it works" />
                </a>
                <a
                  href="#features"
                  className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Features" />
                </a>
                <Suspense>
                  <Show when="signed-out">
                    <Link
                      href="/sign-in"
                      className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                    >
                      <CubeFlipLabel label="Login" />
                    </Link>
                    <Link
                      href="/sign-up"
                      className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
                    >
                      <CubeFlipLabel label="Get Started" />
                    </Link>
                  </Show>
                  <Show when="signed-in">
                    <Link
                      href="/dashboard"
                      className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
                    >
                      <CubeFlipLabel label="Dashboard" />
                    </Link>
                  </Show>
                </Suspense>
              </div>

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
