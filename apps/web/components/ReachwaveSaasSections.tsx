import {
  Check,
  FlaskConical,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Users,
  Video,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { ScrollReveal } from "./ReachwaveScrollMotion";

const USE_CASES = [
  {
    role: "Creators",
    keyword: "GUIDE",
    color: "bg-[#ffd731]",
    icon: Video,
    title: "Drop Guides & Freebies",
    description:
      "Auto-DM your Notion templates, preset packs, or gear links when followers comment.",
    dmPreview: '"Hey! Grab my 2026 Creator Kit →"',
  },
  {
    role: "Coaches & Educators",
    keyword: "COHORT",
    color: "bg-[#e9ccff]",
    icon: Users,
    title: "Fill Webinars & Waitlists",
    description:
      "Send workshop signups, booking links, or cohort forms the moment viewers ask.",
    dmPreview: '"Seats are open! Reserve your spot →"',
  },
  {
    role: "Brands & Stores",
    keyword: "DROP",
    color: "bg-[#55db9c]",
    icon: ShoppingBag,
    title: "Send Product Links & Codes",
    description:
      "Reply in under a second with direct checkout URLs and clickable CTA buttons.",
    dmPreview: '"Use LAUNCH15 on your order →"',
  },
  {
    role: "Studios & Teams",
    keyword: "ANY",
    color: "bg-[#dceeff]",
    icon: Layers,
    title: "Run Rules With Priority",
    description:
      "Connect multiple accounts, target specific posts, filter spam, and track sends.",
    dmPreview: '"@rahul_dev · Delivered in 0.3s"',
  },
];

const SECURITY_PILLARS = [
  {
    icon: KeyRound,
    title: "Official Meta Business Login",
    detail: "Meta OAuth only—no Instagram passwords or Facebook Page needed.",
    chipBg: "bg-[#dceeff]",
  },
  {
    icon: Lock,
    title: "AES-256-GCM Token Vault",
    detail: "Tokens stay encrypted on the backend and never reach the browser.",
    chipBg: "bg-[#e7faef]",
  },
  {
    icon: ShieldCheck,
    title: "Atomic Lock & Cooldowns",
    detail: "1 DM per comment, custom user cooldowns, and owner self-skip.",
    chipBg: "bg-[#ffd731]",
  },
  {
    icon: FlaskConical,
    title: "Dry-Run Rule Simulator",
    detail: "Test keywords, exclusions, and {{username}} DMs before going live.",
    chipBg: "bg-[#e9ccff]",
  },
];

const STARTER_INCLUDES = [
  "Connect Instagram Creator & Business accounts",
  "All Posts or visual Specific Reel/Post targeting",
  "4 keyword match modes + exclude-word filters",
  "Custom DM templates with {{username}} + CTA button",
  "Optional public comment auto-reply",
  "Atomic CommentReplyLock, user cooldown & self-skip",
  "Built-in Rule Simulator & @username Activity logs",
];

export function ReachwaveUseCases({ headingClassName = "" }: { headingClassName?: string }) {
  return (
    <div className="relative z-[2] mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-24">
      <ScrollReveal className="flex flex-col items-start text-left">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-3 py-1 text-[11px] font-extrabold tracking-[0.05em] text-black uppercase">
          <Workflow className="h-3.5 w-3.5 text-[#175fd9]" aria-hidden="true" />
          Built For Every Workflow
        </span>
        <h2 className={`${headingClassName} mt-4 text-[clamp(40px,6.8vw,92px)] leading-[0.84]`}>
          WHO REACHWAVE
          <br />
          IS BUILT FOR.
        </h2>
        <p className="mt-3 max-w-[540px] text-[15px] font-medium leading-[1.48] text-black/80 sm:mt-4 sm:text-[18px]">
          Turn post comments into instant DMs for freebies, cohorts, and drops.
        </p>
      </ScrollReveal>

      {/* 4 Use Case Cards (horizontal snap carousel on phones, grid on tablet/desktop) */}
      <div className="mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
        {USE_CASES.map((item, idx) => {
          const Icon = item.icon;
          return (
            <ScrollReveal
              key={item.role}
              delay={idx * 0.05}
              className="flex w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none"
            >
              <article className="flex w-full flex-col justify-between rounded-[24px] border border-black bg-white p-4 shadow-[4px_5px_0_#000] transition-transform duration-200 hover:-translate-y-0.5 sm:rounded-[26px] sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl border border-black ${item.color} text-black`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-black bg-[#f8fbff] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-black uppercase">
                      Trigger: {item.keyword}
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-extrabold tracking-[0.06em] text-[#175fd9] uppercase">
                    {item.role}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold tracking-tight text-black">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13px] font-medium leading-relaxed text-black/70">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-black/15 bg-[#f4f8ff] px-3 py-2 text-[11px] font-bold text-black/85">
                  {item.dmPreview}
                </div>
              </article>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Trust & Safety Safeguards Bar */}
      <ScrollReveal delay={0.12} className="mt-6 sm:mt-8">
        <div className="rounded-[24px] border border-black bg-white p-4 shadow-[5px_6px_0_#000] sm:rounded-[28px] sm:p-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3 sm:mb-4">
            <p className="text-xs font-extrabold tracking-[0.05em] text-black uppercase">
              Account-Safe Architecture
            </p>
            <span className="text-xs font-semibold text-black/60">
              Official Meta Graph API &amp; tenant isolation
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {SECURITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black ${pillar.chipBg} text-black`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-black">{pillar.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-black/65">
                      {pillar.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}

const PRO_INCLUDES = [
  "Connect up to 5 Instagram Creator & Business accounts",
  "All Posts or visual Specific Reel/Post targeting",
  "4 keyword match modes + exclude-word filters",
  "Custom DM templates with {{username}} + CTA button",
  "Optional public comment auto-reply",
  "Atomic CommentReplyLock, user cooldown & self-skip",
  "Built-in Rule Simulator & @username Activity logs",
];

export function ReachwavePricingSection({
  headingClassName = "",
  ctaSlot,
}: {
  headingClassName?: string;
  ctaSlot: ReactNode;
}) {
  return (
    <div className="relative z-[2] mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <ScrollReveal className="flex flex-col items-start text-left">
        <span className="inline-flex items-center rounded-full border border-black bg-[#ffd731] px-3 py-1 text-[11px] font-extrabold tracking-[0.05em] text-black uppercase">
          Simple Access
        </span>
        <h2 className={`${headingClassName} mt-4 text-[clamp(42px,7vw,96px)] leading-[0.84]`}>
          FREE TO START.
          <br />
          NO SURPRISES.
        </h2>
        <p className="mt-4 max-w-[560px] text-[16px] font-medium leading-[1.48] text-black/80 sm:text-[18px]">
          Start free with 1 Instagram account, or upgrade to ₹50 to connect up to 5 accounts—every
          keyword mode, CTA button, cooldown lock, and activity log is included.
        </p>
      </ScrollReveal>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Free Tier: Creator Starter */}
        <ScrollReveal delay={0.06} className="flex">
          <article className="flex w-full flex-col justify-between rounded-[30px] border-[1.5px] border-black bg-[#f8fbff] p-6 shadow-[7px_8px_0_#000] sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-5">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.06em] text-[#175fd9] uppercase">
                    Creator Starter
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-[var(--font-display)] text-[56px] font-extrabold leading-none text-black">
                      $0
                    </span>
                    <span className="text-sm font-bold text-black/60">/ free to start</span>
                  </div>
                </div>

                <span className="rounded-full border border-black bg-[#55db9c] px-3.5 py-1 text-xs font-extrabold text-black uppercase">
                  No Credit Card
                </span>
              </div>

              <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_INCLUDES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-[13px] font-semibold text-black/85"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black bg-[#55db9c] text-black">
                      <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">{ctaSlot}</div>
          </article>
        </ScrollReveal>

        {/* Paid Tier: Creator Pro */}
        <ScrollReveal delay={0.12} className="flex">
          <article className="flex w-full flex-col justify-between rounded-[30px] border-[1.5px] border-black bg-[#dceeff] p-6 shadow-[7px_8px_0_#000] sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-5">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.06em] text-[#175fd9] uppercase">
                    Creator Pro
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-[var(--font-display)] text-[56px] font-extrabold leading-none text-black">
                      ₹50
                    </span>
                    <span className="text-sm font-bold text-black/60">/ up to 5 accounts</span>
                  </div>
                </div>

                <span className="rounded-full border border-black bg-[#ffd731] px-3.5 py-1 text-xs font-extrabold text-black uppercase">
                  Up to 5 Accounts
                </span>
              </div>

              <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PRO_INCLUDES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-[13px] font-semibold text-black/85"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black bg-[#ffd731] text-black">
                      <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">{ctaSlot}</div>
          </article>
        </ScrollReveal>
      </div>
    </div>
  );
}
