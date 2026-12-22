import type { Metadata } from "next";
import Link from "next/link";
import type { SeoFaqItem } from "../../../components/SeoFaqAccordion";
import { SeoLandingLayout } from "../../../components/SeoLandingLayout";

export const metadata: Metadata = {
  title: "Instagram Story Reply Automation",
  description:
    "Preview ReachWave's upcoming Instagram Story reply automation for links, drops, and FAQs, and start automating Reel comments to DMs 100% free today.",
  alternates: {
    canonical: "/features/story-reply-automation",
  },
  openGraph: {
    type: "website",
    url: "https://reachwave.site/features/story-reply-automation",
    siteName: "ReachWave",
    title: "Instagram Story Reply Automation | ReachWave",
    description:
      "Preview ReachWave's upcoming Instagram Story reply automation for links, drops, and FAQs, and start automating Reel comments to DMs 100% free today.",
  },
};

const FAQS: SeoFaqItem[] = [
  {
    id: "story-status",
    question: "Is Instagram Story reply automation live on ReachWave right now?",
    answer:
      "Not yet—Story reply triggers are planned and currently marked as Coming Soon. Today, ReachWave's live engine automates Instagram Reel and feed post comments into instant private DMs and optional public comment replies, 100% free and unlimited.",
  },
  {
    id: "what-works-today",
    question: "What can I automate on ReachWave immediately while Story triggers are in development?",
    answer:
      "You can connect your Instagram Professional account right now and run unlimited Comment-to-DM rules on All Posts & Reels or specific Reels—with keyword matching, exclude words, CTA link buttons, optional public replies, and live delivery logs.",
  },
  {
    id: "story-pricing",
    question: "Will Story reply automation require a paid plan when it launches?",
    answer:
      "No. ReachWave is 100% free for everyone with unlimited automated DMs, no contact caps, and no credit card required. Standard official Meta / Instagram API rate limits still apply to keep accounts safe.",
  },
  {
    id: "story-account-type",
    question: "What Instagram account type is required for official Meta messaging automation?",
    answer:
      "Meta requires an Instagram Professional account (Creator or Business) connected via official Instagram Business Login so webhooks and automated DM replies remain compliant.",
  },
];

export default function StoryReplyAutomationPage() {
  return (
    <SeoLandingLayout
      badge="Coming Soon · Live Comment-to-DM Available Today"
      h1="Instagram Story Reply Automation"
      subtitle="See how ReachWave plans to turn Story replies and keyword responses into instant DMs for links, drops, and FAQs—and start using our live, 100% free Comment-to-DM engine today."
      primaryCtaLabel="Start Free with Comment-to-DM"
      faqs={FAQS}
      ctaHeadline="Automate Your Reels While Stories Roll Out."
      ctaSubtext="Connect your Instagram Professional account today for unlimited free Comment-to-DM automation—no monthly caps and no credit card required."
    >
      {/* Honest Roadmap Callout */}
      <section className="rounded-[26px] border-[1.5px] border-black bg-[#fffbeb] p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full border border-black bg-[#ffd731] px-3 py-0.5 text-[11px] font-extrabold text-black uppercase">
            Roadmap Status: Coming Soon
          </span>
        </div>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          Honest Status: Story Triggers Are Planned—Comment-to-DM Is Live Today
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-black/80 sm:text-[15px]">
          We never advertise unshipped features as live.{" "}
          <strong className="text-black">Instagram Story reply automation</strong> is currently on
          our roadmap and not yet active inside the ReachWave dashboard. Today, you can sign up free
          and immediately run unlimited{" "}
          <Link
            href="/features/comment-to-dm"
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            Instagram comment to DM automation
          </Link>{" "}
          across your Reels and feed posts using the official Meta Graph API.
        </p>
      </section>

      {/* Section 2: Planned Story Reply Workflows */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          How Story Reply Automation Fits Creator Workflows
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            Instagram Stories generate high-intent replies from your most engaged followers. When a
            creator posts a behind-the-scenes clip or product teaser and says &ldquo;Reply LINK to
            this Story,&rdquo; manually pasting the same URL into dozens of DM threads slows down
            every launch.
          </p>
          <p>
            Our planned <strong className="text-black">Instagram Story reply automation</strong>{" "}
            workflow is designed to extend ReachWave&rsquo;s existing keyword engine—using the same
            official Meta API webhooks, AES-256-GCM encrypted tokens, duplicate-reply protection,
            and per-user cooldowns—so Story keyword responses can automatically deliver links, drop
            alerts, and FAQ answers without manual copy-pasting.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              title: "Story Link Delivery (Planned)",
              body: "Automatically send resource URLs, affiliate links, or YouTube videos when a follower replies to a Story with a trigger keyword.",
            },
            {
              title: "Product Drops & Waitlists (Planned)",
              body: "Turn Story replies during limited launches into instant DM messages with direct checkout or waitlist CTA buttons.",
            },
            {
              title: "Quick FAQ Replies (Planned)",
              body: "Answer recurring Story questions about sizing, timings, or booking links automatically while respecting per-user cooldowns.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-black/15 bg-[#f6f9ff] p-5"
            >
              <h3 className="text-sm font-extrabold text-black">{card.title}</h3>
              <p className="mt-2 text-xs font-medium leading-relaxed text-black/75">{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: What You Can Run Live Right Now */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          What You Can Automate Live on ReachWave Today (100% Free)
        </h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            While Story triggers are being built, you can set up your ReachWave workspace today and
            capture leads from every Reel and feed post—100% free with unlimited DMs, unlimited
            comment triggers, no contact caps, and no credit card required (standard Meta API rate
            limits apply):
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-black">Reel &amp; Post Comment Triggers:</strong> Pin rules to
              specific Reels or run global rules across all posts with Exact, Contains Word,
              Substring, or Any Comment matching.
            </li>
            <li>
              <strong className="text-black">Private DM + Public Comment Reply:</strong> Deliver
              personalized DMs with clickable CTA buttons alongside an optional public comment
              reply.
            </li>
            <li>
              <strong className="text-black">Safe Official Delivery:</strong> Built on Meta&rsquo;s
              official Graph API with atomic one-DM-per-comment locks, a built-in Rule Simulator,
              and real-time Activity logs.
            </li>
          </ul>
          <p className="pt-2">
            Learn how everything stays{" "}
            <Link href="/free" className="font-bold text-[#175fd9] underline underline-offset-2">
              100% free and unlimited
            </Link>{" "}
            or check our{" "}
            <Link href="/docs" className="font-bold text-[#175fd9] underline underline-offset-2">
              setup documentation
            </Link>
            .
          </p>
        </div>
      </section>
    </SeoLandingLayout>
  );
}
