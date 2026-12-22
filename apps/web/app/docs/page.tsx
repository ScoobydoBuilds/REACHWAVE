import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Step-by-step guide to connecting Instagram, configuring keyword-to-DM rules, testing with the simulator, and understanding No Double DMs protection.",
  alternates: { canonical: "/docs" },
};

const DOCS_SECTIONS: LegalSection[] = [
  {
    id: "quick-start",
    title: "Quick Start (60-Second Setup)",
    content: (
      <>
        <p>
          ReachWave turns comments on your Instagram Reels and posts into instant private DM
          conversations using official Meta Graph API webhooks. Learn more about{" "}
          <Link
            href="/features/comment-to-dm"
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            Instagram comment-to-DM automation
          </Link>{" "}
          or see how our{" "}
          <Link href="/free" className="font-bold text-[#175fd9] underline underline-offset-2">
            100% free unlimited plan
          </Link>{" "}
          works.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong className="text-black">Switch to an Instagram Professional Account:</strong>{" "}
            Meta&rsquo;s comment-to-DM webhooks require either an{" "}
            <strong className="text-black">Instagram Creator</strong> or{" "}
            <strong className="text-black">Business</strong> account. Personal accounts must be
            switched in Instagram Settings first.
          </li>
          <li>
            <strong className="text-black">Sign In &amp; Connect Instagram:</strong> Sign in with
            Google, open <strong className="text-black">Dashboard &rarr; Instagram Account</strong>
            , and click <strong className="text-black">Connect Instagram</strong> to authorize
            permissions via Meta Unified Login.
          </li>
          <li>
            <strong className="text-black">Verify Active Webhooks:</strong> Confirm the status pill
            shows <strong className="text-black">Webhooks Active</strong>. If it says{" "}
            <em>Webhook Setup Pending</em>, click <strong className="text-black">Retry Webhooks</strong>.
          </li>
        </ol>
      </>
    ),
  },
  {
    id: "creating-rules",
    title: "Creating Keyword-to-DM Rules",
    content: (
      <>
        <p>
          Open <strong className="text-black">Automations &rarr; Create Automation</strong> to set
          up how Reachwave replies to incoming comments:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Target Scope:</strong> Choose{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">All Posts &amp; Reels</code>{" "}
            or pick{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">Specific Posts</code>{" "}
            visually directly from your synced Instagram media list.
          </li>
          <li>
            <strong className="text-black">Keyword Match Modes:</strong>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">Contains Word</code> —
                Matches a whole word cleanly (e.g.{" "}
                <code className="rounded bg-black/5 px-1 py-0.5 text-xs">link</code> in &ldquo;send
                link please&rdquo;).
              </li>
              <li>
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">Exact Match</code> —
                Triggers only when the entire comment matches your keyword.
              </li>
              <li>
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">Substring</code> —
                Matches when a keyword appears anywhere inside the comment text.
              </li>
              <li>
                <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">Any Comment</code> —
                Replies to every non-empty comment (unless blocked by exclude keywords or cooldowns).
              </li>
            </ul>
          </li>
          <li>
            <strong className="text-black">Exclude Keywords &amp; Priority:</strong> Block unwanted
            comments (such as <code className="rounded bg-black/5 px-1 py-0.5 text-xs">spam</code>{" "}
            or <code className="rounded bg-black/5 px-1 py-0.5 text-xs">collab</code>). When
            multiple rules match the same comment, the rule with the highest{" "}
            <strong className="text-black">Priority</strong> number wins.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "dm-templates-cta",
    title: "DM Templates, {{username}} & CTA Buttons",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="text-black">Dynamic Personalization:</strong> Include{" "}
          <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">{"{{username}}"}</code> inside
          your DM message or public reply to automatically insert the commenter&rsquo;s handle.
        </li>
        <li>
          <strong className="text-black">Clickable CTA Button Card:</strong> Optionally pair a
          button label (up to 20 characters, e.g. <em>Download Guide</em>) with an{" "}
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">https://</code> URL. Reachwave
          sends a Meta Generic Template card with automatic plain-text fallback if a client rejects
          cards.
        </li>
        <li>
          <strong className="text-black">Optional Public Comment Reply:</strong> Automatically leave
          a short reply under the viewer&rsquo;s public comment (e.g.{" "}
          <em>&ldquo;Sent to your DMs!&rdquo;</em>) in addition to the private DM.
        </li>
      </ul>
    ),
  },
  {
    id: "anti-spam-locks",
    title: "No Double DMs & Anti-Spam Protections",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="text-black">Atomic Lock (CommentReplyLock):</strong> Guarantees at most
          1 private DM per comment ID even if Meta fires duplicate webhooks or multiple rules match
          simultaneously. Definite 4xx errors release the lock so retries can succeed; uncertain
          network timeouts retain the lock so commenters are never double-messaged.
        </li>
        <li>
          <strong className="text-black">Per-User Cooldown:</strong> Configure{" "}
          <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">userCooldownMinutes</code>{" "}
          (from 1 minute up to 30 days) on any rule so repeat comments from the same user are
          skipped (<code className="rounded bg-black/5 px-1 py-0.5 text-xs">COOLDOWN_ACTIVE</code>)
          after a successful DM.
        </li>
        <li>
          <strong className="text-black">Self-Skip:</strong> Comments authored by your own connected
          Instagram account (such as pinning your own CTA comment) are automatically ignored (
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">SELF_COMMENT</code>).
        </li>
      </ul>
    ),
  },
  {
    id: "simulator-activity",
    title: "Testing Rules & Reading Activity Logs",
    content: (
      <>
        <p>
          Before turning traffic toward a Reel, click{" "}
          <strong className="text-black">Test Rules</strong> in Dashboard &rarr; Automations to
          open the <strong className="text-black">Rule Simulator</strong>. You can enter a sample
          comment, optional commenter handle, and target post ID to inspect rule evaluation and
          preview the rendered DM without sending real Instagram messages.
        </p>
        <p>
          Once live, <strong className="text-black">Dashboard &rarr; Activity</strong> records every
          processed comment along with the commenter&rsquo;s{" "}
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">@username</code>, matched rule,
          timestamp, and status (<strong className="text-black">Delivered</strong>,{" "}
          <strong className="text-black">Skipped</strong>, <strong className="text-black">Failed</strong>, or{" "}
          <strong className="text-black">Processing</strong>).
        </p>
      </>
    ),
  },
  {
    id: "troubleshooting",
    title: "Common Meta & Token Troubleshooting",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="text-black">7-Day Private Reply Window:</strong> Meta&rsquo;s
          Instagram Messaging policy only permits Private Replies to comments created within the
          last 7 days. Older comments cannot receive comment-triggered DMs.
        </li>
        <li>
          <strong className="text-black">Token Expiration or Changed Password:</strong> Long-lived
          tokens can be verified or refreshed in{" "}
          <strong className="text-black">Instagram Account &rarr; Verify Token / Reconnect</strong>.
        </li>
        <li>
          <strong className="text-black">System Health Check:</strong> Visit{" "}
          <strong className="text-black">Help / Support</strong> in the dashboard to verify backend
          API connectivity (<code className="rounded bg-black/5 px-1 py-0.5 text-xs">/health</code>)
          and check onboarding readiness.
        </li>
      </ul>
    ),
  },
];

export default function DocsPage() {
  return (
    <LegalDocumentLayout
      badge="Documentation"
      title="Reachwave Docs"
      subtitle="Everything you need to connect an Instagram Professional account, build reliable keyword-to-DM flows, and monitor delivery."
      lastUpdated="December 2026"
      activePage="docs"
      sections={DOCS_SECTIONS}
    />
  );
}
