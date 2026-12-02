"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Check,
  Heart,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "./CubeFlipLabel";
import { StickerCheck, StickerCommentBubble, StickerKeywordTag } from "./ReachwaveVisuals";

interface FeedComment {
  id: string;
  user: string;
  avatarBg: string;
  text: string;
  keyword?: string;
  suffix?: string;
  time: string;
  isMatch?: boolean;
}

interface RuleMatchResult {
  commentText: string;
  matchedKeyword: string | null;
  dmReply: string;
  dmUrlLabel: string;
}

const DEFAULT_COMMENTS: FeedComment[] = [
  {
    id: "c1",
    user: "@sam.visuals",
    avatarBg: "#e9ccff",
    text: "The pacing and transitions in this reel are clean!",
    time: "14s",
  },
  {
    id: "c2",
    user: "@nina.builds",
    avatarBg: "#ffd731",
    text: "What tool sends your replies automatically?",
    time: "9s",
  },
  {
    id: "c3",
    user: "@aria.creates",
    avatarBg: "#55db9c",
    text: "Drop the ",
    keyword: "LINK",
    suffix: " please!!",
    time: "2s",
    isMatch: true,
  },
  {
    id: "c4",
    user: "@kyle.motion",
    avatarBg: "#4da2ff",
    text: "Saving this workflow for tomorrow's product drop.",
    time: "1s",
  },
  {
    id: "c5",
    user: "@tara.studio",
    avatarBg: "#e9ccff",
    text: "Need this too! Just saw the story teaser.",
    time: "now",
  },
];

const KEYWORD_RULES: { keyword: string; dmReply: string; dmUrlLabel: string }[] = [
  {
    keyword: "LINK",
    dmReply: "Hey! Here's your early-access link → ",
    dmUrlLabel: "reachwave.io/guide",
  },
  {
    keyword: "PRICE",
    dmReply: "Just sent our Creator Pro pricing + 20% launch code → ",
    dmUrlLabel: "reachwave.io/pricing",
  },
  {
    keyword: "GUIDE",
    dmReply: "Grab the full comment-to-DM setup PDF here → ",
    dmUrlLabel: "reachwave.io/playbook",
  },
];

const STAGE_ITEMS = [
  { label: "Post live", progress: 0.08 },
  { label: "Scrolling", progress: 0.27 },
  { label: "Keyword match", progress: 0.44 },
  { label: "DM triggered", progress: 0.59 },
  { label: "Delivered", progress: 0.78 },
];

const QUICK_PROMPTS = [
  { label: "LINK", comment: "Send me the LINK please!" },
  { label: "PRICE", comment: "What's the PRICE for Pro?" },
  { label: "GUIDE", comment: "Drop the creator GUIDE!" },
  { label: "No match", comment: "Love this edit!" },
];

const CYCLE_DURATION_MS = 10500;

function evaluateComment(raw: string): RuleMatchResult {
  const upper = raw.toUpperCase();
  const matched = KEYWORD_RULES.find((rule) =>
    new RegExp(`\\b${rule.keyword}\\b`, "i").test(upper) || upper.includes(rule.keyword),
  );
  if (matched) {
    return {
      commentText: raw,
      matchedKeyword: matched.keyword,
      dmReply: matched.dmReply,
      dmUrlLabel: matched.dmUrlLabel,
    };
  }
  return {
    commentText: raw,
    matchedKeyword: null,
    dmReply: "No rule triggered — skipped to keep your inbox spam-free.",
    dmUrlLabel: "Cooldown & keyword safe",
  };
}

function renderHighlightedComment(text: string, keyword: string | null) {
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const idx = text.search(new RegExp(escaped, "i"));
  if (idx < 0) return text;
  const before = text.slice(0, idx);
  const hit = text.slice(idx, idx + keyword.length);
  const after = text.slice(idx + keyword.length);
  return (
    <>
      {before}
      <span className="inline-flex items-center rounded-md border border-black bg-[#ffd731] px-1.5 py-0.5 text-[11px] font-extrabold tracking-wide text-black">
        {hit}
      </span>
      {after}
    </>
  );
}

export function HowItWorksShowcase() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [stageIndex, setStageIndex] = useState(prefersReducedMotion ? 4 : 0);
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [draftComment, setDraftComment] = useState("");
  const [customTest, setCustomTest] = useState<RuleMatchResult | null>(null);

  const progress = useMotionValue(prefersReducedMotion ? 0.78 : 0.12);
  const elapsedRef = useRef(prefersReducedMotion ? CYCLE_DURATION_MS * 0.78 : 1200);

  // Subtle mouse-only 3D tilt parallax (zero touch listeners on Android/mobile)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 120, damping: 20, mass: 0.4 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 120, damping: 20, mass: 0.4 });

  const phoneRotateY = useTransform(
    [progress, smoothPointerX],
    ([p, px]) => -10 + Math.sin((p as number) * Math.PI * 2) * 3.0 + (px as number) * 5.5,
  );
  const phoneRotateX = useTransform(
    [progress, smoothPointerY],
    ([p, py]) => 6.2 + Math.cos((p as number) * Math.PI * 2) * 1.8 - (py as number) * 4.5,
  );
  const phoneRotateZ = useTransform(
    progress,
    [0, 0.45, 0.72, 1],
    [-1.4, -0.4, 0.6, -1.4],
  );
  const phoneScale = useTransform(
    progress,
    [0, 0.08, 0.5, 0.85, 1],
    [0.95, 1, 1.025, 1.01, 0.95],
  );
  const phoneEntryY = useTransform(progress, [0, 0.1, 0.92, 1], [14, 0, 0, 8]);

  // Continuous vertical feed scroll
  const feedScrollY = useTransform(
    progress,
    [0, 0.12, 0.38, 0.56, 0.86, 0.96, 1],
    [0, -28, -168, -214, -248, -264, 0],
  );

  // Z-layered parallax popouts
  const keywordPillOpacity = useTransform(progress, [0.34, 0.42, 0.86, 0.93], [0, 1, 1, 0]);
  const keywordPillScale = useTransform(progress, [0.34, 0.43, 0.86, 0.93], [0.85, 1, 1, 0.9]);
  const keywordPillX = useTransform(smoothPointerX, (px) => px * 10);

  const dmOpacity = useTransform(progress, [0.46, 0.55, 0.88, 0.95], [0, 1, 1, 0]);
  const dmY = useTransform(progress, [0.46, 0.57, 0.88, 0.95], [28, 0, 0, 14]);
  const dmX = useTransform([progress, smoothPointerX], ([p, px]) => {
    const enter = (p as number) < 0.56 ? (0.56 - (p as number)) * -180 : 0;
    return Math.max(-24, Math.min(20, enter)) + (px as number) * 14;
  });
  const dmScale = useTransform(progress, [0.46, 0.57, 0.88, 0.95], [0.86, 1, 1, 0.92]);

  const deliveredOpacity = useTransform(progress, [0.62, 0.70, 0.88, 0.95], [0, 1, 1, 0]);
  const deliveredScale = useTransform(progress, [0.62, 0.71, 0.88, 0.95], [0.8, 1, 1, 0.9]);

  const matchHighlightOpacity = useTransform(progress, [0.36, 0.44, 0.88, 0.95], [0, 1, 1, 0]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || prefersReducedMotion || !isPlaying) {
      return;
    }

    let rafId = 0;
    let isInView = true;
    let isVisible = document.visibilityState !== "hidden";
    let lastNow = performance.now();
    let lastStage = -1;

    const tick = (now: number) => {
      rafId = 0;
      if (!isInView || !isVisible) return;

      const dt = Math.min(now - lastNow, 50);
      lastNow = now;
      elapsedRef.current = (elapsedRef.current + dt) % CYCLE_DURATION_MS;

      const p = elapsedRef.current / CYCLE_DURATION_MS;
      progress.set(p);

      const nextStage =
        p < 0.16 ? 0 : p < 0.36 ? 1 : p < 0.52 ? 2 : p < 0.68 ? 3 : 4;
      if (nextStage !== lastStage) {
        lastStage = nextStage;
        setStageIndex(nextStage);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (!rafId && isInView && isVisible) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = Boolean(entry?.isIntersecting);
        if (isInView) ensureLoop();
        else stopLoop();
      },
      { threshold: 0.05 },
    );
    observer.observe(root);

    const onVisibility = () => {
      isVisible = document.visibilityState !== "hidden";
      if (isVisible) ensureLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    ensureLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isPlaying, prefersReducedMotion, progress]);

  const jumpToStage = (idx: number) => {
    const target = STAGE_ITEMS[idx];
    if (!target) return;
    setIsPlaying(false);
    setStageIndex(idx);
    elapsedRef.current = target.progress * CYCLE_DURATION_MS;
    if (prefersReducedMotion) {
      progress.set(target.progress);
    } else {
      animate(progress, target.progress, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    }
  };

  const runLiveCommentTest = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const evaluation = evaluateComment(trimmed);
    setCustomTest(evaluation);
    setDraftComment("");
    setIsPlaying(false);

    // Animate directly to keyword match or DM delivery view depending on rule match
    const targetP = evaluation.matchedKeyword ? 0.78 : 0.44;
    const nextIdx = evaluation.matchedKeyword ? 4 : 2;
    setStageIndex(nextIdx);
    elapsedRef.current = targetP * CYCLE_DURATION_MS;

    if (prefersReducedMotion) {
      progress.set(targetP);
    } else {
      animate(progress, targetP, { duration: 0.55, ease: [0.22, 1, 0.36, 1] });
    }
  };

  const resetToAutoLoop = () => {
    setCustomTest(null);
    setDraftComment("");
    if (!prefersReducedMotion) {
      elapsedRef.current = 1200;
      setStageIndex(0);
      setIsPlaying(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const activeKeyword = customTest
    ? customTest.matchedKeyword ?? "NO MATCH"
    : "LINK";
  const activeComments: FeedComment[] = customTest
    ? DEFAULT_COMMENTS.map((c) =>
        c.id === "c3"
          ? {
              ...c,
              user: "@you",
              text: customTest.commentText,
              keyword: undefined,
              suffix: undefined,
              time: "just now",
              isMatch: Boolean(customTest.matchedKeyword),
            }
          : c,
      )
    : DEFAULT_COMMENTS;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative mx-auto flex w-full max-w-[540px] flex-col items-center lg:mr-0 lg:ml-auto"
    >
      {/* 3D Perspective Stage */}
      <div className="relative flex w-full items-center justify-center py-4 sm:py-5 [perspective:1200px]">
        {/* Decorative floating depth stickers around stage */}
        <motion.div
          style={
            prefersReducedMotion
              ? { z: 40, rotate: -8 }
              : { x: keywordPillX, z: 40, rotate: -8 }
          }
          className="pointer-events-none absolute -top-2 left-2 z-20 hidden sm:block"
        >
          <StickerKeywordTag label={customTest?.matchedKeyword ? `#${customTest.matchedKeyword}` : "#LINK"} />
        </motion.div>

        <div className="pointer-events-none absolute -top-4 right-4 z-10 hidden md:block [transform:translateZ(20px)_rotate(9deg)]">
          <StickerCommentBubble />
        </div>

        {/* Main Floating 3D Instagram Device Frame */}
        <motion.div
          style={{
            rotateY: prefersReducedMotion ? -6 : phoneRotateY,
            rotateX: prefersReducedMotion ? 4 : phoneRotateX,
            rotateZ: prefersReducedMotion ? -0.5 : phoneRotateZ,
            scale: prefersReducedMotion ? 1 : phoneScale,
            y: prefersReducedMotion ? 0 : phoneEntryY,
            transformStyle: "preserve-3d",
          }}
          className="relative w-full max-w-[344px] sm:max-w-[384px]"
        >
          {/* Phone-only wrapper keeps the 3D black backing slab locked strictly to the phone frame */}
          <div className="relative">
            {/* Crisp 3D offset black backing slab */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[32px] border border-black bg-black [transform:translate3d(10px,12px,-22px)] sm:[transform:translate3d(14px,16px,-26px)]"
            />

            {/* Primary Elevated Phone Card */}
            <div className="relative overflow-hidden rounded-[32px] border-[1.5px] border-black bg-white">
            {/* Instagram Post Header */}
            <div className="relative z-10 flex items-center justify-between border-b border-black bg-white px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-black bg-[#4da2ff] text-xs font-extrabold text-white">
                  rw
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1 text-[12px] font-bold text-black">
                    <span>creator.studio</span>
                    <span
                      className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black bg-[#4da2ff] text-[8px] text-white"
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-black/60">
                    Instagram Reel &bull; Interactive demo
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-black bg-[#dceeff] px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-black">
                LIVE
              </span>
            </div>

            {/* Continuously Scrolling Post + Comment Feed Viewport */}
            <div className="relative h-[320px] overflow-hidden bg-white sm:h-[360px]">
              <motion.div
                style={{ y: feedScrollY }}
                className="will-change-transform px-3.5 pt-3 pb-10"
              >
                {/* IG Reel Post Media Card */}
                <div className="relative overflow-hidden rounded-[20px] border border-black bg-[#dceeff] p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[10px] font-bold uppercase text-black">
                      <Play className="h-2.5 w-2.5 fill-black" /> REEL
                    </span>
                    <span className="rounded-full border border-black bg-white px-2.5 py-0.5 text-[10px] font-bold text-black">
                      Comment LINK / PRICE
                    </span>
                  </div>

                  <div className="my-3.5 rounded-2xl border border-black bg-white p-3.5">
                    <p className="font-[var(--font-lateral)] text-[25px] font-extrabold uppercase leading-[0.88] text-black sm:text-[28px]">
                      MY CREATOR STACK + FREE GUIDE
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-black/70">
                      Drop a comment below — Reachwave replies in under a second.
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-black">
                    <div className="flex items-center gap-3 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 fill-[#fb4903] text-black" /> 4.8k
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5 text-black" /> 312
                      </span>
                      <Send className="h-3.5 w-3.5 text-black" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-black/70">
                      Just now
                    </span>
                  </div>
                </div>

                {/* Live Comment Section Divider */}
                <div className="mt-3.5 mb-2 flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-black">
                    Comments
                  </span>
                  <span className="text-[10px] font-semibold text-black/60">
                    Real-time webhook stream
                  </span>
                </div>

                {/* Scrolling Comments Stream */}
                <div className="flex flex-col gap-2.5">
                  {activeComments.map((item) => (
                    <div
                      key={item.id}
                      className="relative rounded-2xl border border-black bg-white p-3 transition-colors"
                    >
                      {item.isMatch && (
                        <motion.div
                          style={{ opacity: matchHighlightOpacity }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#175fd9] bg-[#dceeff]/75"
                        />
                      )}

                      <div className="relative z-10 flex items-start gap-2.5">
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black text-[10px] font-extrabold text-black"
                          style={{ backgroundColor: item.avatarBg }}
                        >
                          {item.user.slice(1, 3).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-bold text-black">
                              {item.user}
                            </span>
                            <span className="text-[10px] font-medium text-black/55">
                              {item.time}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12px] font-medium leading-snug text-black">
                            {customTest && item.id === "c3" ? (
                              renderHighlightedComment(
                                customTest.commentText,
                                customTest.matchedKeyword,
                              )
                            ) : (
                              <>
                                {item.text}
                                {item.keyword && (
                                  <span className="inline-flex items-center rounded-md border border-black bg-[#ffd731] px-1.5 py-0.5 text-[11px] font-extrabold tracking-wide text-black">
                                    {item.keyword}
                                  </span>
                                )}
                                {item.suffix}
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent"
              />
            </div>

            {/* Interactive Comment Input Box inside Phone Frame */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLiveCommentTest(draftComment);
              }}
              className="relative z-10 flex items-center gap-2 border-t border-black bg-[#dceeff] px-3 py-2.5"
            >
              <input
                type="text"
                value={draftComment}
                onChange={(e) => setDraftComment(e.target.value)}
                placeholder='Type a comment (e.g. "Send LINK")...'
                aria-label="Test comment automation"
                className="min-w-0 flex-1 rounded-full border border-black bg-white px-3 py-1.5 text-[11px] font-medium text-black placeholder:text-black/50 focus:outline-none"
              />
              <button
                type="submit"
                className={`${CUBE_TRIGGER_CLASS} shrink-0 cursor-pointer rounded-full border border-black bg-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white [--cube-top-color:#7ee8ff]`}
              >
                <CubeFlipLabel label="Send" />
              </button>
            </form>
            </div>
          </div>

          {/* Stage 3 Floating Keyword Detection Pill */}
          <motion.div
            style={{
              opacity: keywordPillOpacity,
              scale: keywordPillScale,
              x: keywordPillX,
              z: 42,
            }}
            className={`pointer-events-none absolute top-[100px] -left-3 z-20 hidden rounded-full border border-black px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-black sm:inline-flex sm:items-center sm:gap-1.5 ${
              customTest && !customTest.matchedKeyword ? "bg-[#e9e9e9]" : "bg-[#ffd731]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-black" />
            {customTest && !customTest.matchedKeyword
              ? "No Keyword Match"
              : `Matched: "${activeKeyword}"`}
          </motion.div>

          {/* Stage 4 + 5 Emerging 3D DM Notification & Automated Reply Card */}
          <motion.div
            style={{
              opacity: customTest && !customTest.matchedKeyword ? 1 : dmOpacity,
              y: customTest ? 0 : dmY,
              x: customTest ? 0 : dmX,
              scale: customTest ? 1 : dmScale,
              z: 56,
            }}
            className="pointer-events-none absolute inset-x-2.5 bottom-[54px] z-30 sm:inset-x-auto sm:right-[-44px] sm:bottom-[58px] sm:w-[274px]"
          >
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 rounded-[20px] bg-black [transform:translate3d(6px,7px,-10px)]"
            />
            <div
              className={`relative rounded-[20px] border-[1.5px] border-black p-3.5 shadow-[4px_5px_0_#000] sm:shadow-none ${
                customTest && !customTest.matchedKeyword
                  ? "bg-white text-black"
                  : "bg-[#5c4ade] text-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                  <Send className="h-3 w-3" />{" "}
                  {customTest && !customTest.matchedKeyword
                    ? "Rule Engine Check"
                    : "New Reachwave DM"}
                </span>
                <span className="rounded-full border border-black bg-[#e9ccff] px-2 py-0.5 text-[9px] font-extrabold uppercase text-black">
                  {customTest ? "@you" : "@aria.creates"}
                </span>
              </div>

              <div className="mt-2.5 rounded-xl border border-black bg-white p-2.5 text-[12px] font-medium leading-snug text-black">
                {customTest ? (
                  <>
                    &ldquo;{customTest.dmReply}
                    {customTest.matchedKeyword && (
                      <span className="font-bold underline">{customTest.dmUrlLabel}</span>
                    )}
                    &rdquo;
                  </>
                ) : (
                  <>
                    &ldquo;Hey Aria! Here&rsquo;s your early-access link →{" "}
                    <span className="font-bold underline">reachwave.io/guide</span>&rdquo;
                  </>
                )}
              </div>

              <motion.div
                style={{
                  opacity: customTest ? 1 : deliveredOpacity,
                  scale: customTest ? 1 : deliveredScale,
                }}
                className={`mt-2.5 flex items-center justify-between rounded-full border border-black px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-black ${
                  customTest && !customTest.matchedKeyword ? "bg-[#ffd731]" : "bg-[#55db9c]"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 stroke-[2.8]" />{" "}
                  {customTest && !customTest.matchedKeyword
                    ? "Skipped (No Match)"
                    : "Auto DM Delivered"}
                </span>
                <span>{customTest && !customTest.matchedKeyword ? "SAFE" : "0.24s"}</span>
              </motion.div>
            </div>
          </motion.div>

          {/* Bottom-right die-cut checkmark seal */}
          <motion.div
            style={{
              opacity:
                customTest && !customTest.matchedKeyword
                  ? 0
                  : customTest
                    ? 1
                    : deliveredOpacity,
              scale: customTest ? 1 : deliveredScale,
              z: 72,
              rotate: 7,
            }}
            className="pointer-events-none absolute -right-7 -bottom-6 z-40 hidden md:block"
          >
            <StickerCheck />
          </motion.div>
        </motion.div>
      </div>

      {/* Sleek Try Chips + Unified Stage Stepper Dock */}
      <div className="mt-3 flex w-full flex-col items-center gap-3">
        {/* Subtle Quick-Try Keyword Row */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-bold tracking-wide text-black/50 uppercase">
            Try:
          </span>
          {QUICK_PROMPTS.map((preset) => {
            const isPresetSelected = customTest?.commentText === preset.comment;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => runLiveCommentTest(preset.comment)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                  isPresetSelected
                    ? "border-black bg-[#ffd731] text-black shadow-[0_2px_0_#000]"
                    : "border-black/15 bg-white/85 text-black/75 hover:border-black hover:bg-[#ffd731] hover:text-black"
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          {customTest && (
            <button
              type="button"
              onClick={resetToAutoLoop}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/20 bg-white px-2.5 py-0.5 text-[11px] font-bold text-black transition-colors hover:border-black hover:bg-[#dceeff]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Resume
            </button>
          )}
        </div>

        {/* Single-Row Unified Playback & Stage Dock */}
        <div
          className="inline-flex max-w-full items-center gap-1 rounded-full border border-black bg-white p-1 shadow-[0_4px_0_#000]"
          role="group"
          aria-label="Automation playback steps"
        >
          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={() => {
                if (customTest) setCustomTest(null);
                setIsPlaying((prev) => !prev);
              }}
              aria-label={isPlaying ? "Pause animation" : "Play animation"}
              title={isPlaying ? "Pause" : "Play"}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-[#f4f8ff] text-black transition-colors hover:border-black hover:bg-[#dceeff]"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
              )}
            </button>
          )}

          <div className="flex items-center gap-0.5">
            {STAGE_ITEMS.map((item, idx) => {
              const active = idx === stageIndex;
              return (
                <button
                  key={item.label}
                  type="button"
                  title={item.label}
                  aria-label={`Step 0${idx + 1}: ${item.label}`}
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    setCustomTest(null);
                    jumpToStage(idx);
                  }}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                    active
                      ? "bg-black px-3 text-white"
                      : "text-black/50 hover:bg-[#dceeff] hover:text-black"
                  }`}
                >
                  {active ? `0${idx + 1} · ${item.label}` : `0${idx + 1}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
