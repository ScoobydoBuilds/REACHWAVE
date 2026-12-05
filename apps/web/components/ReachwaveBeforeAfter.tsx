"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, Check, Clock, Gauge, Send } from "lucide-react";
import styles from "../app/page.module.css";

type CompareView = "both" | "before" | "after";

const BEFORE_ITEMS = [
  {
    initials: "S",
    avatarBg: "bg-[#ffe2d6]",
    handle: "@sara",
    comment: '"Link?"',
    status: "3h delay",
    urgent: false,
  },
  {
    initials: "M",
    avatarBg: "bg-[#ffd731]",
    handle: "@mark",
    comment: '"Price?"',
    status: "Missed",
    urgent: true,
  },
  {
    initials: "N",
    avatarBg: "bg-[#e9ccff]",
    handle: "@nia",
    comment: '"Guide"',
    status: "Copy-pasting…",
    urgent: false,
  },
] as const;

const AFTER_ITEMS = [
  {
    initials: "S",
    avatarBg: "bg-[#55db9c]",
    handle: "@sara",
    comment: '"Link?"',
    latency: "0.3s",
  },
  {
    initials: "M",
    avatarBg: "bg-[#ffd731]",
    handle: "@mark",
    comment: '"Price?"',
    latency: "0.2s",
  },
  {
    initials: "N",
    avatarBg: "bg-[#e9ccff]",
    handle: "@nia",
    comment: '"Guide"',
    latency: "0.3s",
  },
] as const;

const VIEW_TABS: { id: CompareView; label: string }[] = [
  { id: "both", label: "Side by Side" },
  { id: "before", label: "Before" },
  { id: "after", label: "After" },
];

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

function CountUp({
  target,
  active,
  duration = 1.05,
}: {
  target: number;
  active: boolean;
  duration?: number;
}) {
  const reducedMotion = useReducedMotion() ?? false;
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (reducedMotion || !active) return undefined;
    const controls = animate(0, target, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => setValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [active, duration, reducedMotion, target]);

  return <>{reducedMotion ? target : value}</>;
}

export function ReachwaveBeforeAfter() {
  const [view, setView] = useState<CompareView>("both");
  const [fallbackActive, setFallbackActive] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const inView = useInView(stageRef, { once: true, amount: "some" });
  const active = inView || fallbackActive;

  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) {
      setView("after");
    }
    const timer = window.setTimeout(() => setFallbackActive(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const showBefore = view === "both" || view === "before";
  const showAfter = view === "both" || view === "after";

  return (
    <div ref={stageRef} className="relative z-[3]">
      {/* Mode Switcher */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-full border border-black bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,0.05)]"
          role="tablist"
          aria-label="Compare before and after Reachwave"
        >
          {VIEW_TABS.map((tab) => {
            const tabActive = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tabActive}
                onClick={() => setView(tab.id)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold tracking-[0.03em] uppercase transition-colors sm:px-4 sm:text-[12px] sm:tracking-[0.035em] ${
                  tabActive ? "bg-black text-white" : "text-black hover:bg-[#dceeff]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#ffd731] px-3.5 py-1.5 text-[11px] font-extrabold tracking-[0.04em] uppercase shadow-[0_3px_0_#000]">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          0.3s vs 4h manual
        </span>
      </div>

      {/* Comparison Stage */}
      <div
        className={`relative grid grid-cols-1 items-stretch gap-6 ${
          view === "both" ? "lg:grid-cols-2 lg:gap-8" : "mx-auto max-w-[740px]"
        }`}
      >
        {/* Center Transformation Arrow Badge (desktop side-by-side) */}
        {view === "both" && (
          <motion.div
            initial={reducedMotion ? false : { scale: 0.85 }}
            animate={active || reducedMotion ? { scale: 1 } : undefined}
            transition={{ duration: 0.45, delay: 0.15, ease: EASE_OUT_EXPO }}
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black bg-[#ffd731] text-black shadow-[0_5px_0_#000] lg:flex"
            aria-hidden="true"
          >
            <ArrowRight className="h-5 w-5 stroke-[2.6]" />
          </motion.div>
        )}

        {/* BEFORE: Physical Manual Inbox Card */}
        {showBefore && (
          <article className="flex h-full flex-col justify-between gap-4 rounded-[24px] border-[1.5px] border-black bg-[#f7f7f9] p-4 text-black shadow-[8px_10px_0_#d4d7de] transition-transform duration-200 hover:-translate-y-1 sm:gap-5 sm:rounded-[30px] sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#fb4903] px-3 py-1 text-[11px] font-extrabold tracking-[0.04em] text-white uppercase">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Before • Manual
                </span>
                <span className="rounded-full border border-black/20 bg-white px-3 py-1 text-[11px] font-bold text-black/65">
                  4h avg wait
                </span>
              </div>

              <p
                className={`${styles.displayText} mt-5 text-[48px] leading-[0.84] sm:text-[58px]`}
              >
                <CountUp target={47} active={active} duration={0.95} /> UNREAD
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {BEFORE_ITEMS.map((item) => (
                <div
                  key={item.handle}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black bg-white px-4 py-3 shadow-[0_3px_0_rgba(0,0,0,0.08)]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black text-[11px] font-extrabold text-black ${item.avatarBg}`}
                      aria-hidden="true"
                    >
                      {item.initials}
                    </span>
                    <div className="flex items-center gap-2 text-[14px]">
                      <span className="font-bold text-black">{item.handle}</span>
                      <span className="text-black/65">{item.comment}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      item.urgent
                        ? "border-black bg-[#fb4903] text-white"
                        : "border-black/25 bg-[#f1f1f4] text-black/70"
                    }`}
                  >
                    {item.urgent && <AlertCircle className="h-3 w-3" aria-hidden="true" />}
                    {item.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-black/15 bg-white px-4 py-3.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.04em] uppercase">
                <span className="text-black/65">Response Rate</span>
                <span className="text-[#c43200]">
                  <CountUp target={18} active={active} duration={0.9} />%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-black/10 bg-black/10">
                <motion.div
                  initial={reducedMotion ? { width: "18%" } : { width: "0%" }}
                  animate={active || reducedMotion ? { width: "18%" } : undefined}
                  transition={{ duration: 0.9, delay: 0.15, ease: EASE_OUT_EXPO }}
                  className="h-full rounded-full bg-[#fb4903]"
                />
              </div>
            </div>
          </article>
        )}

        {/* AFTER: Physical Reachwave Autopilot Card */}
        {showAfter && (
          <article className="flex h-full flex-col justify-between gap-4 rounded-[24px] border-[1.5px] border-black bg-[#0a0f1c] p-4 text-white shadow-[8px_10px_0_#4da2ff] transition-transform duration-200 hover:-translate-y-1 sm:gap-5 sm:rounded-[30px] sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#55db9c] px-3 py-1 text-[11px] font-extrabold tracking-[0.04em] text-black uppercase">
                  <Send className="h-3 w-3" aria-hidden="true" />
                  After • Reachwave
                </span>
                <span className="rounded-full border border-black bg-[#4da2ff] px-3 py-1 text-[11px] font-extrabold text-black">
                  0.3s reply
                </span>
              </div>

              <p
                className={`${styles.displayText} mt-5 text-[48px] leading-[0.84] text-white! sm:text-[58px]`}
              >
                <CountUp target={47} active={active} duration={1.15} /> / 47 SENT
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {AFTER_ITEMS.map((item) => (
                <div
                  key={item.handle}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#131b2e] px-4 py-3 shadow-[0_4px_12px_rgba(0,0,0,0.28)]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black text-[11px] font-extrabold text-black ${item.avatarBg}`}
                      aria-hidden="true"
                    >
                      {item.initials}
                    </span>
                    <div className="flex items-center gap-2 text-[14px]">
                      <span className="font-bold text-white">{item.handle}</span>
                      <span className="text-white/75">{item.comment}</span>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[11px] font-extrabold text-black">
                    <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                    DM • {item.latency}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#131b2e] px-4 py-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.04em] uppercase">
                <span className="text-white/75">Response Rate</span>
                <span className="text-[#55db9c]">
                  <CountUp target={100} active={active} duration={1.2} />%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={reducedMotion ? { width: "100%" } : { width: "0%" }}
                  animate={active || reducedMotion ? { width: "100%" } : undefined}
                  transition={{ duration: 1.2, delay: 0.2, ease: EASE_OUT_EXPO }}
                  className="h-full rounded-full bg-[#55db9c]"
                />
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
