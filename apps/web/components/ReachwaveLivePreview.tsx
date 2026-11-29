"use client";

import { useEffect, useState } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "./CubeFlipLabel";
import { StickerCheck, StickerKeywordTag } from "./ReachwaveVisuals";
import styles from "../app/page.module.css";

interface TriggerScenario {
  id: string;
  keyword: string;
  handle: string;
  comment: string;
  matchType: string;
  dmText: string;
  latency: string;
}

const SCENARIOS: TriggerScenario[] = [
  {
    id: "link",
    keyword: "#LINK",
    handle: "@aria.creates",
    comment: "Send me the link please!",
    matchType: "EXACT",
    dmText: "Hey! Here is your early-access link → reachwave.io",
    latency: "0.3s",
  },
  {
    id: "pricing",
    keyword: "PRICING",
    handle: "@devon.studio",
    comment: "What's the price for the creator plan?",
    matchType: "CONTAINS_WORD",
    dmText: "Just sent our pricing tiers + 20% creator launch code!",
    latency: "0.2s",
  },
  {
    id: "preset",
    keyword: "PRESET",
    handle: "@maya.frames",
    comment: "Drop the Lightroom preset pack!",
    matchType: "SPECIFIC_REEL",
    dmText: "Here's your private download link for the LUT pack!",
    latency: "0.4s",
  },
];

export function ReachwaveLivePreview() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotionQuery.matches || isPaused) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCENARIOS.length);
    }, 3800);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const current = SCENARIOS[activeIndex] ?? SCENARIOS[0]!;

  return (
    <div
      className={styles.splitPreviewCardWrap}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <StickerKeywordTag
        className={styles.introTagSticker}
        label={current.keyword}
      />

      <div className={styles.splitPreviewCard}>
        <div className={styles.splitLeft}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={styles.liveDotBadge}>
              <span
                className="inline-block h-2 w-2 rounded-full border border-black bg-black animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
              LIVE TRIGGER &bull; {current.latency}
            </span>

            <div className="flex items-center gap-1" role="tablist" aria-label="Trigger examples">
              {SCENARIOS.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveIndex(idx)}
                    className={`${CUBE_TRIGGER_CLASS} cursor-pointer rounded-full border border-black px-2.5 py-1 text-[10px] font-bold tracking-[0.04em] uppercase transition-colors ${
                      selected
                        ? "bg-black text-white [--cube-top-color:#7ee8ff]"
                        : "bg-white text-black [--cube-top-color:#175fd9] hover:bg-[#e9e9e9]"
                    }`}
                  >
                    <CubeFlipLabel label={item.keyword} />
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={current.id}
            className="flex flex-col gap-3 animate-card-enter motion-reduce:animate-none"
          >
            <div className={styles.mockCommentBox}>
              <strong>{current.handle}</strong> commented:
              <br />
              &ldquo;{current.comment}&rdquo;
            </div>

            <div className={styles.mockDmBox}>
              <strong>Reachwave DM</strong> &bull; {current.matchType}{" "}
              <code>{current.keyword}</code>
              <br />
              &ldquo;{current.dmText}&rdquo;
            </div>
          </div>
        </div>

        <div className={styles.splitRight}>
          <StickerCheck />
          <span className={styles.splitRightLabel}>
            AUTO
            <br />
            DELIVERED
          </span>
        </div>
      </div>
    </div>
  );
}
