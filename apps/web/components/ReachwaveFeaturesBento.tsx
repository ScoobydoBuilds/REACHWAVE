"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { ArrowRight, Check, Clock, Gauge, Lock, Play, Send, ShieldCheck, UserX } from "lucide-react";
import styles from "../app/page.module.css";
import { ScrollReveal } from "./ReachwaveScrollMotion";
import creatorDmPhoto from "../public/images/creators/creator-dm.jpg";
import reelDeskPhoto from "../public/images/creators/reel-desk.jpg";
import reelLifestylePhoto from "../public/images/creators/reel-lifestyle.jpg";
import reelStudioPhoto from "../public/images/creators/reel-studio.jpg";

type TargetScope = "reel" | "all";

interface ReelPreview {
  id: string;
  image: StaticImageData;
  alt: string;
  pinned?: boolean;
}

const CREATOR_REELS: ReelPreview[] = [
  {
    id: "studio",
    image: reelStudioPhoto,
    alt: "Creator filming a skincare product Reel in a sunlit home studio",
    pinned: true,
  },
  {
    id: "lifestyle",
    image: reelLifestylePhoto,
    alt: "Lifestyle creator recording a vertical Reel on her smartphone",
  },
  {
    id: "desk",
    image: reelDeskPhoto,
    alt: "Design creator preparing a camera and laptop desk tutorial Reel",
  },
];

export function ReachwaveFeaturesBento() {
  const [targetScope, setTargetScope] = useState<TargetScope>("reel");

  return (
    <div className="relative z-[3] grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* 1. Instant DMs — Photo-First Dark Anchor Card (6 cols) */}
      <ScrollReveal delay={0} className="flex lg:col-span-6">
        <article className="flex w-full flex-col justify-between gap-4 rounded-[24px] border border-black bg-black p-4 text-white transition-transform duration-200 hover:-translate-y-0.5 sm:rounded-[30px] sm:p-6">
        <div className="relative h-[260px] w-full overflow-hidden rounded-[20px] border border-white/20 sm:h-[340px] lg:h-auto lg:min-h-[380px] lg:flex-1 lg:rounded-[22px]">
          <Image
            src={creatorDmPhoto}
            alt="Creator smiling while checking automated Instagram replies on her phone"
            fill
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover object-[center_20%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

          {/* Top latency pill */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-black bg-[#55db9c] px-2.5 py-1 text-[10px] font-extrabold tracking-[0.04em] text-black uppercase">
              <Gauge className="h-3 w-3" aria-hidden="true" />
              0.3s
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/75 px-2.5 py-1 text-[10px] font-bold tracking-[0.04em] text-white uppercase backdrop-blur-xs">
              <Lock className="h-2.5 w-2.5 text-[#55db9c]" aria-hidden="true" />
              Meta API
            </span>
          </div>

          {/* Bottom floating Comment -> DM visual strip */}
          <div className="absolute inset-x-3.5 bottom-3.5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-fit rounded-xl border border-white/25 bg-black/80 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-xs">
              <span className="text-white/60">@alex:</span> &ldquo;LINK&rdquo;
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-2xl border border-black bg-[#4da2ff] px-3.5 py-2 text-[12px] font-extrabold text-black">
              <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>DM Sent &rarr; Creator Kit</span>
            </div>
          </div>
        </div>

        {/* Compact Speed & Delivery Highlights */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          <div className="rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2.5">
            <p className="text-[9px] font-bold tracking-[0.04em] text-[#55db9c] uppercase sm:text-[10px]">
              Speed
            </p>
            <p className="mt-0.5 text-[11px] font-extrabold text-white sm:text-[12px]">~0.3s DM</p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2.5">
            <p className="text-[9px] font-bold tracking-[0.04em] text-[#93c5fd] uppercase sm:text-[10px]">
              Action CTA
            </p>
            <p className="mt-0.5 text-[11px] font-extrabold text-white sm:text-[12px]">Link Button</p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2.5">
            <p className="text-[9px] font-bold tracking-[0.04em] text-[#ffd731] uppercase sm:text-[10px]">
              Thread
            </p>
            <p className="mt-0.5 text-[11px] font-extrabold text-white sm:text-[12px]">Public Reply</p>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h3 className={`${styles.displayText} text-[44px] leading-[0.84] text-white! sm:text-[54px]`}>
              INSTANT DMs
            </h3>
            <p className="mt-2 text-[15px] font-medium text-white/80">
              Comment to inbox in under a second.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.04em] text-white uppercase">
            1 DM / Comment
          </span>
        </div>
        </article>
      </ScrollReveal>

      {/* Right Stack (6 cols) */}
      <div className="flex flex-col gap-5 lg:col-span-6">
        {/* 2. Post Targeting — 3 Creator Reel Thumbnails (Sky Card) */}
        <ScrollReveal delay={0.08} className="flex flex-1">
          <article className="flex w-full flex-1 flex-col justify-between gap-4 rounded-[30px] border border-black bg-[#dceeff] p-5 text-black transition-transform duration-200 hover:-translate-y-0.5 sm:p-6">
          <div className="grid grid-cols-3 gap-2.5">
            {CREATOR_REELS.map((reel) => {
              const highlighted = targetScope === "all" || Boolean(reel.pinned);
              return (
                <div
                  key={reel.id}
                  className={`relative aspect-[3/4] overflow-hidden rounded-[18px] border transition-all duration-200 ${
                    highlighted
                      ? "border-black opacity-100 ring-2 ring-black"
                      : "border-black/35 opacity-55 grayscale-[35%]"
                  }`}
                >
                  <Image
                    src={reel.image}
                    alt={reel.alt}
                    fill
                    sizes="(max-width: 1024px) 30vw, 15vw"
                    className="object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                  {reel.pinned && targetScope === "reel" && (
                    <span className="absolute top-2 left-2 rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-extrabold tracking-[0.04em] text-black uppercase">
                      #1 Pin
                    </span>
                  )}

                  <span
                    className={`absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full border border-black ${
                      highlighted ? "bg-[#55db9c] text-black" : "bg-black/65 text-white"
                    }`}
                    aria-hidden="true"
                  >
                    {highlighted ? <Check className="h-3.5 w-3.5" /> : <Play className="h-3 w-3" />}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className={`${styles.displayText} text-[40px] leading-[0.84] sm:text-[46px]`}>
                POST TARGETING
              </h3>
              <p className="mt-1.5 text-[15px] font-medium text-black/85">
                One Reel or your whole feed.
              </p>
            </div>

            <div
              className="inline-flex rounded-full border border-black bg-white p-1"
              role="tablist"
              aria-label="Targeting mode"
            >
              {(
                [
                  { id: "reel", label: "1 Reel" },
                  { id: "all", label: "All Posts" },
                ] as const
              ).map((tab) => {
                const selected = targetScope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTargetScope(tab.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.04em] uppercase transition-colors ${
                      selected ? "bg-black text-white" : "text-black hover:bg-[#edf5ff]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
          </article>
        </ScrollReveal>

        {/* 3. No Double DMs — Visual Lock Funnel + Clear Safeguard Breakdown (White Card) */}
        <ScrollReveal delay={0.14}>
          <article className="flex flex-col justify-between gap-4 overflow-hidden rounded-[30px] border border-black bg-white p-5 text-black transition-transform duration-200 hover:-translate-y-0.5 sm:p-6">
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-[20px] border border-black bg-[#f7f9fc] p-2.5 sm:flex-nowrap sm:justify-between sm:gap-2 sm:px-4 sm:py-3">
            <div className="shrink-0 rounded-xl border border-black bg-white px-2.5 py-1.5 text-center sm:px-3 sm:py-2">
              <p className="text-[13px] font-extrabold leading-none sm:text-[15px]">2x</p>
              <p className="mt-1 text-[9px] font-bold tracking-[0.04em] text-black/60 uppercase sm:text-[10px]">
                Comments
              </p>
            </div>

            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-black/50 sm:h-4 sm:w-4" aria-hidden="true" />

            <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black bg-[#ffd731] px-2.5 py-1.5 text-[10px] font-extrabold tracking-[0.03em] uppercase whitespace-nowrap sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[11px] sm:tracking-[0.04em]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
              Atomic Lock
            </div>

            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-black/50 sm:h-4 sm:w-4" aria-hidden="true" />

            <div className="shrink-0 rounded-xl border border-black bg-[#55db9c] px-2.5 py-1.5 text-center sm:px-3 sm:py-2">
              <p className="text-[13px] font-extrabold leading-none sm:text-[15px]">1x</p>
              <p className="mt-1 text-[9px] font-bold tracking-[0.04em] text-black uppercase whitespace-nowrap sm:text-[10px]">
                DM Sent
              </p>
            </div>
          </div>

          <div>
            <h3 className={`${styles.displayText} text-[40px] leading-[0.84] sm:text-[46px]`}>
              NO DOUBLE DMs
            </h3>
            <p className="mt-1.5 text-[14px] font-medium text-black/75">
              Built-in spam protection so you never accidentally message someone twice.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-start gap-2.5 rounded-2xl border border-black/15 bg-[#f7f9fc] px-3 py-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black bg-[#ffd731] text-black">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              </span>
              <p className="text-[12px] leading-snug font-medium text-black/80">
                <strong className="font-extrabold text-black">Atomic Lock:</strong> If Meta retries a
                comment or two rules match, only 1 DM is sent.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-black/15 bg-[#f7f9fc] px-3 py-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black bg-[#e9ccff] text-black">
                <Clock className="h-3 w-3" aria-hidden="true" />
              </span>
              <p className="text-[12px] leading-snug font-medium text-black/80">
                <strong className="font-extrabold text-black">User Cooldown (e.g. 24h):</strong>{" "}
                Skips repeat comments from the same person until your cooldown expires.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-black/15 bg-[#f7f9fc] px-3 py-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black bg-[#dceeff] text-black">
                <UserX className="h-3 w-3" aria-hidden="true" />
              </span>
              <p className="text-[12px] leading-snug font-medium text-black/80">
                <strong className="font-extrabold text-black">Self-Skip:</strong> Ignores comments
                from your own account so you never DM yourself.
              </p>
            </div>
          </div>
          </article>
        </ScrollReveal>
      </div>
    </div>
  );
}
