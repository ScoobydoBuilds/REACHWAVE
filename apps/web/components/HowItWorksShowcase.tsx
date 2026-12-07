"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  Check,
  CheckCircle2,
  Film,
  Link2,
  MessageCircle,
  Pause,
  Play,
  Send,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { InstagramMark, ReachwaveLogoMark } from "./ReachwaveVisuals";

interface StepSpec {
  id: number;
  num: string;
  title: string;
  subtitle: string;
  badge: string;
}

const STEPS: StepSpec[] = [
  {
    id: 0,
    num: "01",
    title: "Connect your Instagram",
    subtitle: "Authorize your Creator or Business account in one click.",
    badge: "Meta Official OAuth",
  },
  {
    id: 1,
    num: "02",
    title: "Pick a post or reel",
    subtitle: "Choose one specific Reel or apply it across all posts.",
    badge: "Post Selector",
  },
  {
    id: 2,
    num: "03",
    title: "Write your DM or use preset + link",
    subtitle: "Type a custom short DM or keep our preset—just paste your link.",
    badge: "DM Message & Link",
  },
  {
    id: 3,
    num: "04",
    title: "Users comment your keyword",
    subtitle: "Viewers comment your trigger word on your post or Reel.",
    badge: "Live Detection",
  },
  {
    id: 4,
    num: "05",
    title: "DM sent to every matching user",
    subtitle: "Every commenter receives your short link DM in under a second.",
    badge: "Auto Delivery",
  },
  {
    id: 5,
    num: "06",
    title: "See every sent DM in dashboard",
    subtitle: "Track who received your DM and check delivery status live.",
    badge: "Dashboard Activity",
  },
];

const RECIPIENTS = [
  { handle: "@rahul_dev", comment: "Send LINK please!", bg: "#dceeff", time: "2s ago", speed: "0.24s" },
  { handle: "@aria.creates", comment: "LINK!", bg: "#ffd731", time: "5s ago", speed: "0.28s" },
  { handle: "@kyle.motion", comment: "Drop the link 🙌", bg: "#d3f9e7", time: "9s ago", speed: "0.31s" },
];

const SAMPLE_REELS = [
  { id: "r1", label: "Edit Breakdown", color: "from-[#ffeaa7] to-[#ffd731]", selected: false },
  { id: "r2", label: "Free Presets", color: "from-[#dceeff] to-[#4da2ff]", selected: true },
  { id: "r3", label: "Desk Setup", color: "from-[#e9ccff] to-[#c490ff]", selected: false },
];

interface HowItWorksShowcaseProps {
  headingClassName?: string;
  ctaSlot: ReactNode;
}

const DEFAULT_PRESET_MESSAGE = "Here's the link →";

export function HowItWorksShowcase({
  headingClassName = "",
  ctaSlot,
}: HowItWorksShowcaseProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [demoMessage, setDemoMessage] = useState(DEFAULT_PRESET_MESSAGE);
  const [demoLink, setDemoLink] = useState("reachwave.io/presets");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || !isPlaying) return;

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 3600);

    return () => window.clearInterval(timer);
  }, [isPlaying, prefersReducedMotion]);

  const currentStep = STEPS[activeStep] ?? STEPS[0]!;
  const cleanMessage = demoMessage.trim() || DEFAULT_PRESET_MESSAGE;
  const cleanLink = demoLink.trim() || "reachwave.io/presets";

  const handleSelectStep = (idx: number) => {
    setActiveStep(idx);
    setIsPlaying(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative z-[2] mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-7 px-4 py-12 sm:gap-10 sm:px-8 sm:py-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:px-12 lg:py-24"
    >
      {/* Left Column: Heading + 6 Interactive Steps + CTA */}
      <div className="flex flex-col items-start text-left">
        <h2 className={`${headingClassName} text-[clamp(44px,7.2vw,96px)] leading-[0.84]`}>
          FROM COMMENT
          <br />
          TO CONVERSATION.
        </h2>

        <p className="mt-3 max-w-[480px] text-[15px] font-medium leading-[1.45] tracking-[-0.01em] text-black/80 sm:mt-4 sm:text-[17px]">
          Six simple steps from connecting your account to tracking every delivered DM.
        </p>

        {/* Mobile Compact Step Picker (prevents vertical sprawl & text truncation) */}
        <div className="mt-5 w-full sm:hidden">
          <div
            className="grid grid-cols-6 gap-1.5"
            role="tablist"
            aria-label="How Reachwave works steps"
          >
            {STEPS.map((step, idx) => {
              const active = idx === activeStep;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectStep(idx)}
                  className={`flex h-9 cursor-pointer items-center justify-center rounded-xl border text-xs font-extrabold transition-all ${
                    active
                      ? "border-black bg-black text-[#ffd731] shadow-[2px_2px_0_#175fd9]"
                      : "border-black/20 bg-white text-black"
                  }`}
                >
                  {step.num}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 rounded-2xl border border-black bg-[#dceeff] px-3.5 py-3 shadow-[3px_3px_0_#000]">
            <p className="text-[14px] leading-snug font-extrabold text-black">
              {currentStep.num}. {currentStep.title}
            </p>
            <p className="mt-0.5 text-[12px] leading-snug font-medium text-black/75">
              {currentStep.subtitle}
            </p>
          </div>
        </div>

        {/* Tablet & Desktop 6 Interactive Steps */}
        <ol className="mt-6 hidden w-full max-w-[540px] gap-2 sm:grid sm:grid-cols-2 lg:grid-cols-1">
          {STEPS.map((step, idx) => {
            const active = idx === activeStep;
            return (
              <li key={step.num}>
                <button
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  aria-current={active ? "step" : undefined}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    active
                      ? "border-black bg-[#dceeff] shadow-[3px_3px_0_#000]"
                      : "border-black/15 bg-white/90 hover:border-black/40 hover:bg-[#f2f7ff]"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black text-[11px] font-extrabold ${
                      active ? "bg-black text-[#ffd731]" : "bg-[#f4f8ff] text-black"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-snug font-extrabold text-black sm:text-[14px]">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug font-medium text-black/65">
                      {step.subtitle}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">{ctaSlot}</div>
      </div>

      {/* Right Column: Synced Live Step Preview Stage */}
      <div className="w-full max-w-[580px] justify-self-center lg:justify-self-end">
        <div className="overflow-hidden rounded-[28px] border-[1.5px] border-black bg-[#f4f8ff] shadow-[7px_8px_0_#000]">
          {/* Stage Top Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-black bg-white px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-6 items-center rounded-full border border-black bg-[#ffd731] px-2.5 text-[10px] font-extrabold tracking-wider text-black uppercase">
                Step {currentStep.num} / 06
              </span>
              <span className="truncate text-xs font-extrabold text-black">
                {currentStep.badge}
              </span>
            </div>

            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? "Pause step tour" : "Play step tour"}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-black/20 bg-[#f4f8ff] px-2.5 text-[11px] font-bold text-black transition-colors hover:border-black hover:bg-[#dceeff]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Auto</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Synced Step Visual Body */}
          <div className="relative min-h-[340px] p-5 sm:min-h-[360px] sm:p-6">
            <AnimatePresence mode="wait">
              {activeStep === 0 && (
                <motion.div
                  key="step-0"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="flex h-full flex-col justify-between gap-4"
                >
                  <div className="rounded-2xl border border-black bg-white p-5 shadow-[3px_3px_0_#000]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-black bg-[#dceeff] text-black">
                          <InstagramMark className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-black">@studio.maya</p>
                          <p className="text-xs font-medium text-black/60">
                            Instagram Creator Account
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-black bg-[#55db9c] px-2.5 py-1 text-[10px] font-extrabold text-black uppercase">
                        <Check className="h-3 w-3 stroke-[2.6]" aria-hidden="true" />
                        Connected
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl border border-black/15 bg-[#f8fbff] px-3 py-2.5">
                        <p className="text-[10px] font-bold text-black/50 uppercase">Webhooks</p>
                        <p className="mt-0.5 font-bold text-[#065f46]">Comments Active</p>
                      </div>
                      <div className="rounded-xl border border-black/15 bg-[#f8fbff] px-3 py-2.5">
                        <p className="text-[10px] font-bold text-black/50 uppercase">Security</p>
                        <p className="mt-0.5 font-bold text-black">Meta Graph API</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-xs font-semibold text-black/60">
                    Connect once via Meta Unified Login — no Facebook Page setup needed.
                  </p>
                </motion.div>
              )}

              {activeStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-black">
                      <Film className="h-4 w-4 text-[#175fd9]" aria-hidden="true" />
                      Select Post or Reel
                    </span>
                    <span className="rounded-full border border-black/15 bg-white px-2.5 py-0.5 text-[10px] font-bold text-black/70">
                      1 Reel Selected
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {SAMPLE_REELS.map((reel) => (
                      <div
                        key={reel.id}
                        className={`relative overflow-hidden rounded-2xl border p-2.5 transition-all ${
                          reel.selected
                            ? "border-[2px] border-black bg-white shadow-[4px_4px_0_#000]"
                            : "border-black/20 bg-white/75 opacity-75"
                        }`}
                      >
                        <div
                          className={`aspect-[3/4] w-full rounded-xl border border-black/20 bg-gradient-to-br ${reel.color} p-2 flex flex-col justify-between`}
                        >
                          <span className="self-start rounded-full bg-black/75 px-2 py-0.5 text-[9px] font-bold text-white uppercase">
                            Reel
                          </span>
                          {reel.selected && (
                            <span className="inline-flex items-center gap-1 self-end rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[9px] font-extrabold text-black">
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                              Picked
                            </span>
                          )}
                        </div>
                        <p className="mt-2 truncate text-[11px] font-extrabold text-black">
                          {reel.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeStep === 2 && (
                <motion.div
                  key="step-2"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-4"
                >
                  <div className="rounded-2xl border border-black bg-white p-4 shadow-[3px_3px_0_#000]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-black">
                        <Sparkles className="h-3.5 w-3.5 text-[#175fd9]" aria-hidden="true" />
                        DM Message &amp; Link
                      </span>
                      <span className="rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[10px] font-extrabold text-black">
                        Keyword: LINK
                      </span>
                    </div>

                    {/* Side-by-side: Write custom DM (or use preset) + Paste link */}
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.2fr_1fr]">
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold tracking-wide text-black/55 uppercase">
                            DM Message
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsPlaying(false);
                              setDemoMessage(DEFAULT_PRESET_MESSAGE);
                            }}
                            className="cursor-pointer rounded-full border border-black/15 bg-[#f4f8ff] px-2 py-0.5 text-[9px] font-bold text-[#175fd9] transition-colors hover:border-black hover:bg-[#dceeff]"
                          >
                            Use Preset
                          </button>
                        </div>
                        <label className="flex items-center gap-2 rounded-xl border border-black/20 bg-[#f8fbff] px-3 py-2 focus-within:border-black">
                          <MessageCircle
                            className="h-3.5 w-3.5 shrink-0 text-black/55"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={demoMessage}
                            onChange={(e) => setDemoMessage(e.target.value)}
                            onFocus={() => setIsPlaying(false)}
                            aria-label="Write your DM message or use preset"
                            placeholder="Write your short DM..."
                            className="min-w-0 flex-1 bg-transparent text-xs font-bold text-black placeholder:text-black/40 focus:outline-none"
                          />
                        </label>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold tracking-wide text-black/55 uppercase">
                            Paste Link
                          </span>
                          <span className="rounded-full bg-black px-2 py-0.5 text-[9px] font-bold text-white uppercase">
                            Auto
                          </span>
                        </div>
                        <label className="flex items-center gap-2 rounded-xl border border-black/20 bg-[#f8fbff] px-3 py-2 focus-within:border-black">
                          <Link2
                            className="h-3.5 w-3.5 shrink-0 text-[#175fd9]"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={demoLink}
                            onChange={(e) => setDemoLink(e.target.value)}
                            onFocus={() => setIsPlaying(false)}
                            aria-label="Paste your link into preset DM"
                            placeholder="Paste your link..."
                            className="min-w-0 flex-1 bg-transparent text-xs font-bold text-black placeholder:text-black/40 focus:outline-none"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Compact 1-Line DM Preview (kept intentionally small) */}
                    <div className="mt-3">
                      <p className="mb-1.5 text-[10px] font-bold tracking-wide text-black/50 uppercase">
                        DM Sent Preview
                      </p>
                      <div className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-black bg-[#0a0f1c] px-3.5 py-2 text-xs text-white">
                        <span className="truncate font-medium">
                          {cleanMessage}{" "}
                          <span className="font-bold text-[#93c5fd] underline">{cleanLink}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-xs font-semibold text-black/60">
                    Type your own message or click Use Preset, then paste your link beside it.
                  </p>
                </motion.div>
              )}

              {activeStep === 3 && (
                <motion.div
                  key="step-3"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-black">
                      <MessageCircle className="h-4 w-4 text-[#175fd9]" aria-hidden="true" />
                      Reel Comments Stream
                    </span>
                    <span className="rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[10px] font-extrabold text-black">
                      3 Matched
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {RECIPIENTS.map((item) => (
                      <div
                        key={item.handle}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0_#000]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black text-[10px] font-extrabold text-black"
                            style={{ backgroundColor: item.bg }}
                          >
                            {item.handle.slice(1, 3).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-black">
                              {item.handle}
                            </p>
                            <p className="truncate text-xs font-medium text-black/75">
                              {item.comment}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-extrabold text-black uppercase">
                          LINK
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeStep === 4 && (
                <motion.div
                  key="step-4"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-black">
                      <Send className="h-4 w-4 text-[#175fd9]" aria-hidden="true" />
                      Instant Auto-DMs Dispatched
                    </span>
                    <span className="rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[10px] font-extrabold text-black">
                      All Delivered
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {RECIPIENTS.map((item) => (
                      <div
                        key={item.handle}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0_#000]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-extrabold text-black">{item.handle}</p>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-black/70">
                            DM: &ldquo;{cleanMessage}{" "}
                            <span className="font-bold text-[#175fd9] underline">{cleanLink}</span>
                            &rdquo;
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[10px] font-extrabold text-black">
                          <Check className="h-3 w-3 stroke-[2.6]" aria-hidden="true" />
                          {item.speed}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeStep === 5 && (
                <motion.div
                  key="step-5"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between rounded-2xl border border-black bg-white px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <ReachwaveLogoMark size={22} />
                      <span className="text-xs font-extrabold text-black">
                        Dashboard · Activity Log
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-[#e7faef] px-2.5 py-0.5 text-[10px] font-extrabold text-[#065f46]">
                      <Activity className="h-3 w-3" aria-hidden="true" />
                      3 / 3 Sent
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-black bg-white shadow-[3px_3px_0_#000]">
                    <div className="grid grid-cols-[1.2fr_1fr_auto] gap-2 border-b border-black/10 bg-[#f8fbff] px-3.5 py-2 text-[10px] font-extrabold tracking-wider text-black/50 uppercase">
                      <span>Recipient</span>
                      <span>Trigger</span>
                      <span>Status</span>
                    </div>
                    <div className="divide-y divide-black/10">
                      {RECIPIENTS.map((item) => (
                        <div
                          key={item.handle}
                          className="grid grid-cols-[1.2fr_1fr_auto] items-center gap-2 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-black">{item.handle}</p>
                            <p className="text-[10px] text-black/50">{item.time}</p>
                          </div>
                          <span className="truncate font-semibold text-black/70">
                            LINK · Reel
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#e7faef] px-2 py-0.5 text-[10px] font-extrabold text-[#065f46]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Sent
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Step Progress Dots */}
          <div className="flex items-center justify-center gap-1.5 border-t border-black/15 bg-white px-4 py-2.5">
            {STEPS.map((step, idx) => (
              <button
                key={step.num}
                type="button"
                aria-label={`View step ${step.num}: ${step.title}`}
                onClick={() => handleSelectStep(idx)}
                className={`h-2 cursor-pointer rounded-full transition-all ${
                  idx === activeStep ? "w-7 bg-black" : "w-2 bg-black/20 hover:bg-black/45"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
