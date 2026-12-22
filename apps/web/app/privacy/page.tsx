import type { Metadata } from "next";
import Link from "next/link";
import { createLegalBusinessInfoSection } from "../../components/LegalBusinessInfo";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";
import { BUSINESS_EMAIL, LEGAL_ENTITY_NAME, SITE_NAME } from "../../lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How ReachWave (operated by VEKKTOR) collects, encrypts, processes, and deletes account, billing, and Instagram Graph API data.",
  alternates: { canonical: "/privacy" },
};

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content: (
      <>
        <p>
          {SITE_NAME} (operated by {LEGAL_ENTITY_NAME}) is an Instagram DM and comment automation
          platform built on official Meta / Instagram APIs. This Privacy Policy explains what
          information is processed when you sign in, connect an Instagram Professional account, run
          comment automations, or subscribe to a paid plan.
        </p>
        <p>
          {SITE_NAME} follows a minimal-data approach: we only store the data required to
          authenticate your workspace, evaluate your keyword rules, prevent duplicate DMs, manage
          subscription billing status, and show delivery activity inside your dashboard.
        </p>
      </>
    ),
  },
  {
    id: "data-we-collect",
    title: "Information We Process",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="text-black">Account &amp; Authentication Details:</strong> When you
          sign in with Google via Clerk, we receive your Clerk user identifier, email address,
          display name, and profile image to create and isolate your Reachwave workspace.
        </li>
        <li>
          <strong className="text-black">Connected Instagram Account Data:</strong> When you
          authorize an Instagram Creator or Business account, we store your Instagram account ID,
          handle (<code className="rounded bg-black/5 px-1 py-0.5 text-xs">@username</code>), profile picture URL, webhook subscription status, token expiration
          timestamp, and your OAuth access token encrypted with AES-256-GCM at rest.
        </li>
        <li>
          <strong className="text-black">Automation Rules &amp; Media References:</strong> Rule
          names, trigger keywords, excluded words, cooldown settings, target post/Reel IDs, DM reply
          templates, and optional CTA link labels/URLs you configure.
        </li>
        <li>
          <strong className="text-black">Comment Webhook &amp; Delivery Logs:</strong> When Meta
          delivers a comment webhook on a connected account, we process the comment ID, text (for
          real-time keyword evaluation), commenter ID and username (when provided by Meta), matching
          rule ID, delivery status, Meta message ID, and anti-spam{" "}
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">CommentReplyLock</code> entries.
        </li>
        <li>
          <strong className="text-black">Subscription &amp; Billing Status:</strong> When you
          upgrade to Creator Pro or redeem a promotional coupon, we store your plan tier, Razorpay
          payment/order reference ID, payment amount, currency, and subscription period status. We
          never receive or store card numbers, CVVs, or UPI PINs.
        </li>
      </ul>
    ),
  },
  {
    id: "how-we-use-data",
    title: "How We Use Data",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>Authenticate your dashboard session and enforce strict per-user tenant isolation.</li>
        <li>
          Match incoming Instagram comments against your active rules and send automated private
          replies or optional public comment replies through Meta&rsquo;s official APIs.
        </li>
        <li>
          Enforce duplicate-reply locking (
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">CommentReplyLock</code>), self-comment skipping, and
          per-user cooldown timers so commenters are not spammed.
        </li>
        <li>
          Display recent Reels/posts inside the rule builder and surface delivery statuses inside
          your Activity log.
        </li>
      </ul>
    ),
  },
  {
    id: "data-sharing",
    title: "Data Sharing & Subprocessors",
    content: (
      <>
        <p>
          We <strong className="text-black">never sell, rent, or trade</strong> your Instagram
          data, commenter information, or OAuth tokens to advertisers or data brokers.
        </p>
        <p>Data is exchanged only with essential infrastructure providers required to operate the service:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Meta Platforms, Inc.:</strong> To complete Instagram
            OAuth, receive comment webhooks, read your account media list, and dispatch DM or
            comment replies on your behalf.
          </li>
          <li>
            <strong className="text-black">Clerk:</strong> To manage Google OAuth sign-in,
            session tokens, and account authentication security.
          </li>
          <li>
            <strong className="text-black">Razorpay:</strong> To process Creator Pro plan
            payments and verify cryptographic payment signatures. Reachwave never receives or
            stores your raw credit/debit card numbers or UPI PINs.
          </li>
          <li>
            <strong className="text-black">Supabase (PostgreSQL):</strong> To host our relational
            database with Row Level Security (RLS) and strict TLS certificate verification for
            workspace records and AES-256-GCM encrypted tokens.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "security",
    title: "Security & Token Protection",
    content: (
      <p>
        Instagram OAuth access tokens are encrypted using authenticated AES-256-GCM encryption on
        the backend and are never returned to client browsers. Incoming webhooks from Clerk (via
        Svix signatures) and Meta (via HMAC SHA-256 request signatures) are cryptographically
        verified before processing.
      </p>
    ),
  },
  {
    id: "retention-deletion",
    title: "Data Retention & Deletion",
    content: (
      <>
        <p>You retain full control over your connected accounts and stored records:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Disconnecting Instagram:</strong> Clicking{" "}
            <em>Disconnect</em> in Dashboard &rarr; Instagram Account immediately removes your
            encrypted OAuth token and all automation rules tied to that Instagram account.
          </li>
          <li>
            <strong className="text-black">Deleting Your Account:</strong> Deleting your Clerk
            user account triggers webhook cleanup that cascades and removes your Reachwave user
            record, connected accounts, automation rules, and activity logs.
          </li>
          <li>
            You can also revoke {SITE_NAME}&rsquo;s permissions anytime directly inside your
            Instagram Settings &rarr; Apps and Websites, or follow our step-by-step{" "}
            <Link href="/data-deletion" className="font-bold text-[#175fd9] underline underline-offset-2">
              Data Deletion Instructions
            </Link>
            .
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "changes",
    title: "Updates & Contact",
    content: (
      <p>
        We may update this Privacy Policy as {SITE_NAME} evolves or as Meta Platform requirements
        change. Material changes will update the &ldquo;Last updated&rdquo; date at the top of this
        page. For privacy inquiries or data-deletion requests, email {LEGAL_ENTITY_NAME} directly at{" "}
        <a
          href={`mailto:${BUSINESS_EMAIL}`}
          className="font-bold text-black underline underline-offset-2"
        >
          {BUSINESS_EMAIL}
        </a>
        .
      </p>
    ),
  },
  createLegalBusinessInfoSection(),
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      badge="Legal & Privacy"
      title="Privacy Policy"
      subtitle="Clear details on how ReachWave (operated by VEKKTOR) handles your account, encrypted Meta tokens, billing status, and Instagram automation logs."
      lastUpdated="December 2026"
      activePage="privacy"
      sections={PRIVACY_SECTIONS}
    />
  );
}
