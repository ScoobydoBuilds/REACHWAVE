import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";
import { getSupportEmail } from "../../lib/site";

export const metadata: Metadata = {
  title: "Support & Help",
  description:
    "Public setup troubleshooting, Instagram Professional account requirements, data deletion steps, and workspace support for ReachWave.",
  alternates: { canonical: "/support" },
};

export default function PublicSupportPage() {
  const supportEmail = getSupportEmail();

  const sections: LegalSection[] = [
    {
      id: "account-requirements",
      title: "Instagram Account Requirements",
      content: (
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Creator or Business Account Required:</strong> Meta&rsquo;s
            comment-to-DM webhooks and private reply APIs work only on Instagram Professional
            (Creator or Business) accounts. Personal Instagram accounts cannot grant webhook scopes
            until switched in Instagram Settings.
          </li>
          <li>
            <strong className="text-black">No Facebook Page Needed:</strong> Reachwave uses
            Instagram Business Login via official Meta OAuth so you can authorize directly with your
            Instagram credentials.
          </li>
        </ul>
      ),
    },
    {
      id: "troubleshooting",
      title: "Common Setup & Delivery Checks",
      content: (
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Webhook Setup Pending:</strong> Open{" "}
            <strong className="text-black">Dashboard &rarr; Instagram Account</strong> and click{" "}
            <strong className="text-black">Retry Webhooks</strong>. If permissions were skipped
            during OAuth, reconnect via Meta Unified Login with all requested scopes approved.
          </li>
          <li>
            <strong className="text-black">No Double DMs &amp; Cooldowns:</strong> Every comment
            webhook acquires an atomic{" "}
            <code className="rounded bg-black/5 px-1 py-0.5 text-xs">CommentReplyLock</code> (1 DM
            per comment ID). Test keywords, exclude filters, and{" "}
            <code className="rounded bg-black/5 px-1 py-0.5 text-xs">{"{{username}}"}</code>{" "}
            rendering in the Rule Simulator before enabling rules live.
          </li>
          <li>
            <strong className="text-black">Signed-In Diagnostics:</strong> If you already have an
            account, visit{" "}
            <Link href="/dashboard/support" className="font-bold text-[#175fd9] underline">
              Dashboard Support
            </Link>{" "}
            for your live setup readiness checklist and backend API health check.
          </li>
        </ul>
      ),
    },
    {
      id: "data-deletion",
      title: "Account Disconnect & Data Deletion",
      content: (
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Disconnect Instagram Anytime:</strong> Inside{" "}
            <strong className="text-black">Dashboard &rarr; Instagram Account</strong>, clicking{" "}
            <em>Disconnect</em> deletes your AES-256-GCM encrypted OAuth token and clears automation
            rules tied to that profile.
          </li>
          <li>
            <strong className="text-black">Delete Workspace &amp; Logs:</strong> Deleting your Clerk
            user account triggers webhook cleanup that removes your Reachwave workspace record,
            connected accounts, automations, and activity logs. You can also revoke access directly
            in Instagram under <em>Settings &rarr; Apps and Websites</em>.
          </li>
        </ul>
      ),
    },
    {
      id: "contact",
      title: "Getting Further Help",
      content: (
        <div className="space-y-3">
          {supportEmail ? (
            <p>
              For account support, Meta App Review inquiries, or privacy/data-deletion requests,
              email{" "}
              <a
                href={`mailto:${supportEmail}`}
                className="font-bold text-[#175fd9] underline underline-offset-4"
              >
                {supportEmail}
              </a>
              .
            </p>
          ) : (
            <p>
              For technical setup walkthroughs, start with the{" "}
              <Link href="/docs" className="font-bold text-[#175fd9] underline underline-offset-4">
                Reachwave Documentation
              </Link>{" "}
              or review our{" "}
              <Link href="/privacy" className="font-bold text-[#175fd9] underline underline-offset-4">
                Privacy Policy
              </Link>{" "}
              for data-deletion details. Signed-in users can also check live API connectivity from{" "}
              <Link
                href="/dashboard/support"
                className="font-bold text-[#175fd9] underline underline-offset-4"
              >
                Dashboard Support
              </Link>
              .
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <LegalDocumentLayout
      badge="Help & Support"
      title="Support & Onboarding Help"
      subtitle="Setup troubleshooting, Meta Business Login requirements, account disconnect instructions, and workspace diagnostics."
      lastUpdated="December 2026"
      activePage="support"
      sections={sections}
    />
  );
}
