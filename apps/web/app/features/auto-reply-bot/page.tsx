import type { Metadata } from "next";
import Link from "next/link";
import type { SeoFaqItem } from "../../../components/SeoFaqAccordion";
import { SeoLandingLayout } from "../../../components/SeoLandingLayout";

export const metadata: Metadata = {
  title: "Instagram Auto Reply Bot for Comments & DMs",
  description:
    "Run a 24/7 Instagram auto reply bot for comments and DMs on the official Meta API. Unlimited keyword triggers and free DMs—no credit card required.",
  alternates: {
    canonical: "/features/auto-reply-bot",
  },
  openGraph: {
    type: "website",
    url: "https://reachwave.site/features/auto-reply-bot",
    siteName: "ReachWave",
    title: "Instagram Auto Reply Bot for Comments & DMs | ReachWave",
    description:
      "Run a 24/7 Instagram auto reply bot for comments and DMs on the official Meta API. Unlimited keyword triggers and free DMs—no credit card required.",
  },
};

const FAQS: SeoFaqItem[] = [
  {
    id: "safe-bot",
    question: "Is an Instagram auto reply bot safe to use with my creator or business account?",
    answer:
      "Yes, when it uses Meta's official Instagram Graph API. ReachWave never asks for your Instagram password and never automates a browser session. All comment triggers and private DM replies go through official Meta webhooks and API endpoints.",
  },
  {
    id: "ai-replies-status",
    question: "Does ReachWave support AI-generated replies (Instagram auto reply AI) today?",
    answer:
      "Right now, ReachWave runs fast, deterministic keyword-based rules (Exact, Contains Word, Substring, or Any Comment) with customizable DM templates, {{username}} personalization, and optional public comment replies. AI-generated replies are planned and marked as coming soon.",
  },
  {
    id: "limits",
    question: "How many automatic replies can the ReachWave Instagram DM bot send per month?",
    answer:
      "ReachWave is 100% free with unlimited automated DMs and unlimited keyword triggers—no monthly DM caps, no contact caps, and no credit card required. Standard Instagram and official Meta API rate limits still apply to protect account health.",
  },
  {
    id: "prevent-spam",
    question: "How does ReachWave stop my Instagram comment reply bot from spamming followers?",
    answer:
      "Every matched comment acquires an atomic one-DM-per-comment lock (CommentReplyLock) so no commenter gets duplicate DMs. You can also configure exclude keywords, per-user cooldown timers, and automatic self-comment skipping.",
  },
  {
    id: "test-before-live",
    question: "Can I test my Instagram automatic reply rules before turning them on?",
    answer:
      "Yes. ReachWave includes a built-in Rule Simulator in the dashboard where you can type sample comments and preview which rule matches and how your DM renders—without sending real Instagram messages.",
  },
];

export default function AutoReplyBotPage() {
  return (
    <SeoLandingLayout
      badge="Official Meta API · 24/7 Keyword Bot"
      h1="Instagram Auto Reply Bot for Comments & DMs"
      subtitle="Automate 24/7 Instagram comment replies and instant private DMs with keyword rules built on the official Meta Graph API—100% free and unlimited."
      primaryCtaLabel="Launch Your Free Bot"
      faqs={FAQS}
      ctaHeadline="Run Your Auto Reply Bot 24/7."
      ctaSubtext="Connect your Instagram Professional account in under a minute. Unlimited keyword triggers and automatic DMs—100% free, with no credit card required."
    >
      {/* Section 1: 24/7 Keyword Triggers */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          How ReachWave&rsquo;s 24/7 Instagram Auto Reply Bot Works
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            When a Reel picks up momentum overnight, manually answering hundreds of &ldquo;link
            please&rdquo; or &ldquo;price?&rdquo; comments is impossible. ReachWave works as a
            reliable <strong className="text-black">Instagram auto reply bot</strong> that listens
            for real-time Meta comment webhooks 24/7 and immediately sends your configured private
            DM and optional public comment reply.
          </p>
          <p>
            Unlike bloated marketing suites, our{" "}
            <strong className="text-black">Instagram comment reply bot</strong> focuses on
            predictable, deterministic control. You choose whether a rule applies to{" "}
            <strong className="text-black">All Posts &amp; Reels</strong> or specific posts, select
            a matching strategy (<strong className="text-black">Contains Word</strong>,{" "}
            <strong className="text-black">Exact Match</strong>,{" "}
            <strong className="text-black">Substring</strong>, or{" "}
            <strong className="text-black">Any Comment</strong>), add exclude keywords, and
            personalize your reply with{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">{"{{username}}"}</code> and a
            clickable CTA button URL. Explore the full workflow on our{" "}
            <Link
              href="/features/comment-to-dm"
              className="font-bold text-[#175fd9] underline underline-offset-2"
            >
              Instagram comment to DM automation
            </Link>{" "}
            page.
          </p>
        </div>
      </section>

      {/* Section 2: Official Meta API vs Risky Bots */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-7">
          <h2 className="text-xl font-extrabold tracking-tight text-black">
            Official Meta API Safety vs. Risky Browser Extensions
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
            <p>
              Many unofficial <strong className="text-black">Instagram DM bot</strong> tools and
              Chrome extensions ask for your Instagram password or hijack browser cookies to click
              buttons on your behalf. Those methods violate Instagram&rsquo;s Terms of Use and
              frequently trigger checkpoints, action blocks, or account restrictions.
            </p>
            <p>
              ReachWave takes the official path: you connect your Instagram Creator or Business
              account through Meta&rsquo;s OAuth login, your access token is encrypted at rest with
              AES-256-GCM, and every <strong className="text-black">Instagram automatic reply</strong>{" "}
              is sent through Meta&rsquo;s official Private Replies endpoint—backed by atomic
              one-DM-per-comment locking and per-user cooldowns.
            </p>
          </div>
        </div>

        <div className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-7">
          <h2 className="text-xl font-extrabold tracking-tight text-black">
            Keyword Rules Live Today &middot; AI Chatbot Coming Soon
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
            <p>
              We believe in being transparent about what is live in ReachWave today. Right now,
              you get fast, rule-based{" "}
              <strong className="text-black">Instagram auto reply</strong> automation for comments
              and DMs—ideal when you want exact control over every link, offer, and message sent to
              your audience.
            </p>
            <p>
              <span className="mr-1.5 inline-flex rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-extrabold text-black uppercase">
                Coming Soon
              </span>
              Adaptive <strong className="text-black">Instagram auto reply AI</strong> and
              conversational <strong className="text-black">Instagram chatbot</strong> replies are
              on our roadmap as planned enhancements—not live today. In the meantime, deterministic
              keyword rules give you 100% predictable replies with zero AI hallucination risk.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Free & Unlimited */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          100% Free &amp; Unlimited—No Contact Caps
        </h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            ReachWave is{" "}
            <Link href="/free" className="font-bold text-[#175fd9] underline underline-offset-2">
              100% free for everyone
            </Link>{" "}
            with unlimited automated DMs, unlimited keyword triggers, no contact caps, and no credit
            card required. While ReachWave adds no message limits of its own, standard Instagram and
            official Meta API rate limits (and Meta&rsquo;s 7-day private reply window) apply to
            keep your account safe.
          </p>
          <p>
            Ready to configure your first rule? Follow our{" "}
            <Link href="/docs" className="font-bold text-[#175fd9] underline underline-offset-2">
              60-second setup docs
            </Link>{" "}
            or read our step-by-step{" "}
            <Link
              href="/blog/how-to-auto-reply-on-instagram"
              className="font-bold text-[#175fd9] underline underline-offset-2"
            >
              2026 Instagram auto reply guide
            </Link>
            .
          </p>
        </div>
      </section>
    </SeoLandingLayout>
  );
}
