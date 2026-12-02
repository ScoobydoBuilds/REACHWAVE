import type { Metadata } from "next";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";

export const metadata: Metadata = {
  title: "Terms of Service — Reachwave",
  description:
    "Terms governing use of the Reachwave Instagram Comment-to-DM automation platform.",
};

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of Terms",
    content: (
      <p>
        By creating an account, signing in, or connecting an Instagram Professional account to
        Reachwave, you agree to these Terms of Service and our Privacy Policy. If you are using
        Reachwave on behalf of a brand or organization, you represent that you have authority to bind
        that entity to these terms.
      </p>
    ),
  },
  {
    id: "eligibility",
    title: "Eligibility & Account Requirements",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          You must sign in through an authenticated account (Clerk / Google SSO) and maintain
          accurate account access.
        </li>
        <li>
          Automated comment-to-DM features require a valid{" "}
          <strong className="text-black">Instagram Professional account</strong> (Creator or
          Business) that you own or are authorized to manage.
        </li>
        <li>
          You are responsible for keeping your connected account credentials and workspace rules
          secure.
        </li>
      </ul>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable Use & Meta Platform Compliance",
    content: (
      <>
        <p>When using Reachwave, you agree to abide by all applicable laws as well as Meta&rsquo;s Platform Terms and Instagram Community Guidelines. Specifically, you must not:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Send unsolicited bulk spam, phishing links, malware, deceptive promotions, or abusive
            content through automated DMs or public replies.
          </li>
          <li>
            Attempt to circumvent Instagram messaging limits, 7-day private reply windows, or
            Reachwave&rsquo;s anti-spam lock and cooldown protections.
          </li>
          <li>
            Probe, reverse engineer, overload, or access another user&rsquo;s workspace, tokens, or
            automation data.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-content",
    title: "Your Automations & Links",
    content: (
      <p>
        You retain full ownership and responsibility for all DM message templates, call-to-action
        URLs, public reply templates, and keyword rules configured in your dashboard. Reachwave acts
        solely as a technical automation tool executing rules you explicitly define.
      </p>
    ),
  },
  {
    id: "third-party-apis",
    title: "Third-Party Dependencies (Meta & Clerk)",
    content: (
      <p>
        Reachwave relies on Meta&rsquo;s Instagram Graph API for webhook delivery and messaging, and
        on Clerk for authentication. Because external API availability, webhook latency, token
        policies, and rate limits are controlled by third parties, Reachwave cannot guarantee
        uninterrupted message delivery during Meta outages, token expirations, or permission revocations.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Pausing Rules & Account Termination",
    content: (
      <p>
        You can pause rules, delete automations, disconnect your Instagram account, or delete your
        workspace at any time. We reserve the right to suspend or terminate workspaces that violate
        these Terms, trigger Meta abuse enforcement, or threaten platform stability.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Disclaimer & Limitation of Liability",
    content: (
      <p>
        Reachwave is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without
        warranties of any kind, express or implied. To the maximum extent permitted by law, Reachwave
        and its maintainers are not liable for any indirect, incidental, or consequential damages
        arising from delayed webhooks, revoked Instagram permissions, third-party API downtime, or
        user-configured message content.
      </p>
    ),
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalDocumentLayout
      badge="Legal & Terms"
      title="Terms of Service"
      subtitle="The rules and responsibilities for connecting your Instagram account and running Reachwave comment-to-DM automations."
      lastUpdated="December 2026"
      activePage="terms"
      sections={TERMS_SECTIONS}
    />
  );
}
