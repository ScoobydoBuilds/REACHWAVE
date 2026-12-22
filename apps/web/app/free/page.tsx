import type { Metadata } from "next";
import Link from "next/link";
import type { SeoFaqItem } from "../../components/SeoFaqAccordion";
import { SeoLandingLayout } from "../../components/SeoLandingLayout";

export const metadata: Metadata = {
  title: "100% Free Unlimited Instagram Auto DM",
  description:
    "Use ReachWave for 100% free unlimited Instagram DM automation. No monthly DM limits, no contact caps, and no credit card required—built on Meta API.",
  alternates: {
    canonical: "/free",
  },
  openGraph: {
    type: "website",
    url: "https://reachwave.site/free",
    siteName: "ReachWave",
    title: "100% Free Unlimited Instagram Auto DM | ReachWave",
    description:
      "Use ReachWave for 100% free unlimited Instagram DM automation. No monthly DM limits, no contact caps, and no credit card required—built on Meta API.",
  },
};

const FAQS: SeoFaqItem[] = [
  {
    id: "really-unlimited",
    question: "Is ReachWave really 100% free and unlimited?",
    answer:
      "Yes. ReachWave does not impose monthly DM caps, contact caps, or paywalls on comment triggers. Every automation feature is free for all users. Standard Instagram and official Meta Graph API rate limits still apply to protect your account from spam flags.",
  },
  {
    id: "credit-card",
    question: "Do I need a credit card to sign up or keep using ReachWave?",
    answer:
      "No. You never need to enter a credit card, debit card, or UPI details to create an account, connect an Instagram Professional profile, or send automated DMs.",
  },
  {
    id: "account-type",
    question: "What kind of Instagram account do I need for free Instagram auto DM?",
    answer:
      "Meta requires an Instagram Professional account (Creator or Business) to enable official comment webhooks and private DM replies. Switching from a personal account to a Creator account is free inside Instagram Settings.",
  },
  {
    id: "safety",
    question: "Is free Instagram DM automation safe for my account?",
    answer:
      "Yes. ReachWave runs exclusively on Meta's official Instagram Graph API, encrypts OAuth tokens with AES-256-GCM at rest, enforces a one-DM-per-comment lock to prevent duplicate messages, and supports per-user cooldowns.",
  },
];

export default function FreeUnlimitedPage() {
  return (
    <SeoLandingLayout
      badge="Zero Paywalls · No Credit Card"
      h1="100% Free Unlimited Instagram Auto DM"
      subtitle="Automate Instagram comments and DMs without watching a monthly meter. Every core feature on ReachWave is completely free for all creators and businesses."
      primaryCtaLabel="Claim Your Free Account"
      faqs={FAQS}
      ctaHeadline="Automate Your DMs For Free Today."
      ctaSubtext="No monthly DM limits, no contact caps, and no credit card required. Connect your Instagram Professional account and go live in under a minute."
    >
      {/* Section 1: What's Included Free */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          Everything You Get for Free—With No Hidden Caps
        </h2>
        <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-black/75 sm:text-[15px]">
          Most <strong className="text-black">free Instagram DM automation</strong> tools stop
          working the moment a Reel goes viral, freezing replies once you hit a small contact or
          message ceiling. ReachWave takes the opposite approach: the platform is 100% free for
          everyone, so your comment-to-DM workflows keep running when your posts gain traction.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Unlimited Automated DMs",
              body: "ReachWave imposes zero monthly DM limits of its own. Whether a Reel gets 20 comments or 20,000, ReachWave will not lock your inbox behind a paywall.",
            },
            {
              title: "Unlimited Comment Triggers",
              body: "Build keyword rules for All Posts & Reels or pin dedicated triggers to individual posts with priority ordering and exclude keywords.",
            },
            {
              title: "No Contact Caps",
              body: "We never count or throttle you based on how many followers or commenters have interacted with your account this month.",
            },
            {
              title: "Official Meta API Delivery",
              body: "Every DM and public comment reply is dispatched through Meta's official Graph API webhooks—never through password sharing or browser bots.",
            },
            {
              title: "Built-In Anti-Spam Safety",
              body: "Atomic one-DM-per-comment locking, automatic self-comment skipping, and per-user cooldown timers are included for every user.",
            },
            {
              title: "Rule Simulator & Activity Logs",
              body: "Test how comments match your rules before going live, and inspect delivered, skipped, or failed events inside your Activity dashboard.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-black/15 bg-[#f6f9ff] p-5"
            >
              <h3 className="text-sm font-extrabold text-black">{card.title}</h3>
              <p className="mt-2 text-xs font-medium leading-relaxed text-black/75 sm:text-[13px]">
                {card.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Platform Limits vs Meta Safety Limits */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          Zero ReachWave Limits—Only Standard Meta API Safety Rules
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            When creators look for an <strong className="text-black">Instagram auto reply free</strong>{" "}
            tool, the first question is always whether there is a catch. On ReachWave, there are no
            artificial message quotas, no credit card gates, and no forced billing walls. Every
            user gets full access to{" "}
            <Link
              href="/features/comment-to-dm"
              className="font-bold text-[#175fd9] underline underline-offset-2"
            >
              comment-to-DM automation
            </Link>
            , clickable DM CTA buttons, optional public comment replies, and live delivery logs.
          </p>
          <p>
            The only boundaries that apply are Instagram&rsquo;s own official Meta Platform policies:
            Meta enforces API rate limits per Instagram Professional account to prevent spam, and
            Meta&rsquo;s Private Replies endpoint only allows replying to comments made within the
            last 7 days. Respecting Meta&rsquo;s official rules keeps your account healthy while
            giving you reliable <strong className="text-black">free Instagram auto DM</strong>{" "}
            delivery.
          </p>
          <p>
            Comparing tools before switching? See how ReachWave stacks up in our factual{" "}
            <Link
              href="/manychat-alternative"
              className="font-bold text-[#175fd9] underline underline-offset-2"
            >
              ManyChat alternative breakdown
            </Link>
            , or jump straight into the{" "}
            <Link href="/docs" className="font-bold text-[#175fd9] underline underline-offset-2">
              Quick Start Docs
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Section 3: 3-Step Quick Start */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          3-Step Quick Start
        </h2>
        <ol className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Sign Up Free",
              body: "Create your ReachWave workspace with Google sign-in—no credit card or billing setup required.",
            },
            {
              step: "02",
              title: "Connect Instagram",
              body: "Authorize your Instagram Creator or Business account via official Meta OAuth and verify Webhooks Active.",
            },
            {
              step: "03",
              title: "Launch Unlimited Rules",
              body: "Pick your posts or Reels, define your trigger keywords and DM message, test in the simulator, and switch the rule on.",
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-2xl border border-black bg-[#eef6ff] p-5"
            >
              <span className="inline-flex rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[11px] font-extrabold text-black">
                STEP {item.step}
              </span>
              <h3 className="mt-3 text-base font-extrabold text-black">{item.title}</h3>
              <p className="mt-2 text-xs font-medium leading-relaxed text-black/75 sm:text-sm">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </SeoLandingLayout>
  );
}
