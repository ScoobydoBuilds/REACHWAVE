import type { Metadata } from "next";
import Link from "next/link";
import type { SeoFaqItem } from "../../../components/SeoFaqAccordion";
import { SeoLandingLayout } from "../../../components/SeoLandingLayout";

export const metadata: Metadata = {
  title: "Free Instagram Comment to DM Automation",
  description:
    "Automate Instagram comment to DM replies on posts and Reels for free. Send unlimited instant DMs and public replies using the official Meta API.",
  alternates: {
    canonical: "/features/comment-to-dm",
  },
  openGraph: {
    type: "website",
    url: "https://reachwave.site/features/comment-to-dm",
    siteName: "ReachWave",
    title: "Free Instagram Comment to DM Automation | ReachWave",
    description:
      "Automate Instagram comment to DM replies on posts and Reels for free. Send unlimited instant DMs and public replies using the official Meta API.",
  },
};

const FAQS: SeoFaqItem[] = [
  {
    id: "meta-api",
    question: "Does ReachWave use the official Meta Instagram API?",
    answer:
      "Yes. ReachWave connects exclusively through Meta's official Instagram Business Login and Graph API webhooks. We never ask for your Instagram password, never use unofficial scrapers, and never run risky browser scripts.",
  },
  {
    id: "reels-and-posts",
    question: "Can I run Instagram Reels auto DM on one specific Reel instead of every post?",
    answer:
      "Yes. When creating an automation rule, you can target either All Posts & Reels or pick individual Reels and feed posts directly from your synced Instagram media list.",
  },
  {
    id: "double-dms",
    question: "How does ReachWave prevent duplicate DMs on the same comment?",
    answer:
      "Every incoming comment webhook acquires an atomic one-DM-per-comment lock (CommentReplyLock) before sending. You can also set optional per-user cooldown timers and exclude keywords so repeat commenters are never spammed.",
  },
  {
    id: "free-limits",
    question: "Are there any monthly DM limits on comment to DM automation?",
    answer:
      "No. ReachWave is 100% free for everyone with unlimited automated DMs and unlimited comment triggers—no monthly caps, no contact caps, and no credit card required. Standard official Instagram / Meta API rate limits still apply to keep your account safe.",
  },
  {
    id: "public-reply",
    question: "Can ReachWave post a public comment auto reply along with the private DM?",
    answer:
      "Yes. You can configure an optional public comment reply template (for example, 'Sent to your DMs!') that runs alongside your private DM message and optional CTA button.",
  },
];

export default function CommentToDmFeaturePage() {
  return (
    <SeoLandingLayout
      badge="Official Meta API · 100% Free"
      h1="Free Instagram Comment to DM Automation"
      subtitle="Turn 'Comment LINK for DM' on your Instagram posts and Reels into instant private messages and public comment replies—100% free with unlimited DMs."
      primaryCtaLabel="Start Comment-to-DM Free"
      faqs={FAQS}
      ctaHeadline="Turn Every Comment Into a DM."
      ctaSubtext="Connect your Instagram Professional account in under a minute. Unlimited comment triggers and automated DMs—completely free, with no credit card required."
    >
      {/* Section 1: How Comment LINK for DM works */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          How &ldquo;Comment LINK for DM&rdquo; Works on Posts and Reels
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-black/75 sm:text-[15px]">
          <p>
            Instagram does not make captions clickable, so asking viewers to leave a keyword like{" "}
            <strong className="text-black">LINK</strong>,{" "}
            <strong className="text-black">GUIDE</strong>, or{" "}
            <strong className="text-black">PRICE</strong> in the comments has become the fastest way
            for creators and brands to deliver resources without sending people back to a bio link.
            With ReachWave&rsquo;s <strong className="text-black">Instagram comment automation</strong>,
            every qualifying comment on your Reels or feed posts triggers a real-time Meta webhook
            that evaluates your rules and sends a private DM straight to the commenter&rsquo;s inbox.
          </p>
          <p>
            You control exactly how each rule matches incoming comments. Choose{" "}
            <strong className="text-black">Contains Word</strong> to catch whole words inside longer
            comments, <strong className="text-black">Exact Match</strong> for strict single-word
            triggers, <strong className="text-black">Substring</strong> for partial matches, or{" "}
            <strong className="text-black">Any Comment</strong> to reply to every commenter on a
            launch post. Add exclude keywords to filter out unwanted phrases, use{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">{"{{username}}"}</code> to
            personalize your message, and attach an optional clickable CTA button URL inside the DM.
          </p>
        </div>
      </section>

      {/* Section 2: Public comment reply + private DM flow */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-7">
          <h2 className="text-xl font-extrabold tracking-tight text-black">
            Public Comment Auto Reply + Private DM Flow
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
            <p>
              Great <strong className="text-black">comment to DM Instagram</strong> workflows do two
              things at once: they deliver the link privately and acknowledge the commenter publicly
              in the thread. ReachWave lets you pair your private DM with an optional{" "}
              <strong className="text-black">Instagram comment auto reply</strong> so other viewers
              see active engagement and know the link is genuinely being sent.
            </p>
            <p>
              To protect your account reputation, ReachWave automatically skips your own replies,
              acquires an atomic reply lock so the same comment never receives two DMs, and respects
              optional per-user cooldown timers. Before going live, you can test any comment text
              inside the built-in Rule Simulator to preview the exact rendered DM without sending a
              single real message.
            </p>
          </div>
        </div>

        <div className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-7">
          <h2 className="text-xl font-extrabold tracking-tight text-black">
            Unlimited Free DMs via the Official Meta API
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-black/75 sm:text-[15px]">
            <p>
              ReachWave is{" "}
              <Link href="/free" className="font-bold text-[#175fd9] underline underline-offset-2">
                100% free and unlimited for everyone
              </Link>
              . There are no monthly DM caps, no active-contact limits, no paywalls, and no credit
              card required to connect your account or launch{" "}
              <strong className="text-black">Instagram Reels auto DM</strong> campaigns.
            </p>
            <p>
              While ReachWave imposes zero DM limits of its own, all automated messages are delivered
              through Meta&rsquo;s official Graph API, which means standard Instagram and Meta API
              rate limits and Meta&rsquo;s 7-day private reply window still apply to keep your
              creator or business account compliant and safe. Curious how this compares to
              contact-capped tools? Read our{" "}
              <Link
                href="/manychat-alternative"
                className="font-bold text-[#175fd9] underline underline-offset-2"
              >
                ManyChat alternative comparison
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Creator Use Cases */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          Practical Creator &amp; Business Use Cases
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Reel Link Drops",
              body: "Ask viewers to comment LINK on a tutorial or product Reel and send the exact resource URL with a clickable DM button.",
            },
            {
              title: "Lead Magnets & Guides",
              body: "Deliver Notion templates, PDF checklists, or workshop signup pages automatically when followers comment a keyword.",
            },
            {
              title: "Product & Pricing Inquiries",
              body: "Catch comments containing PRICE or DETAILS and immediately reply with store links, sizing info, or booking pages.",
            },
            {
              title: "Launch & Giveaway Posts",
              body: "Pin dedicated rules to a single announcement post while keeping a separate fallback rule active across the rest of your profile.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-black/15 bg-[#f6f9ff] p-4"
            >
              <h3 className="text-sm font-extrabold text-black">{item.title}</h3>
              <p className="mt-2 text-xs font-medium leading-relaxed text-black/75">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 3-Step Setup */}
      <section className="rounded-[26px] border border-black/15 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-black sm:text-2xl">
          3-Step Setup in Under 60 Seconds
        </h2>
        <ol className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Connect Instagram via Meta OAuth",
              body: "Sign in to ReachWave and authorize your Instagram Creator or Business account directly through Meta's official login dialog—no Facebook Page required.",
            },
            {
              step: "02",
              title: "Create Your Keyword-to-DM Rule",
              body: "Choose All Posts or pick a specific Reel, set your trigger keywords, write your DM message and optional public comment reply, and preview it in the Rule Simulator.",
            },
            {
              step: "03",
              title: "Activate & Monitor Delivery",
              body: "Toggle your rule on. Incoming comments trigger instant DMs and appear in your Activity log with delivery status and commenter handles.",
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
        <p className="mt-5 text-sm font-medium text-black/75">
          Want a full walkthrough of match modes, cooldowns, and webhook checks? Visit the{" "}
          <Link href="/docs" className="font-bold text-[#175fd9] underline underline-offset-2">
            ReachWave Documentation
          </Link>
          .
        </p>
      </section>
    </SeoLandingLayout>
  );
}
