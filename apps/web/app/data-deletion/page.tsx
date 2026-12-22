import type { Metadata } from "next";
import { createLegalBusinessInfoSection } from "../../components/LegalBusinessInfo";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";
import { BUSINESS_EMAIL, LEGAL_ENTITY_NAME, SITE_NAME } from "../../lib/site";

export const metadata: Metadata = {
  title: "Data Deletion Instructions",
  description:
    "Step-by-step instructions to disconnect your Instagram account and request permanent data deletion from ReachWave (operated by VEKKTOR).",
  alternates: { canonical: "/data-deletion" },
};

const DATA_DELETION_SECTIONS: LegalSection[] = [
  {
    id: "disconnect-instagram",
    title: "Step 1: Disconnect Instagram Inside ReachWave",
    content: (
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Sign in to your {SITE_NAME} account and open{" "}
          <strong className="text-black">Dashboard &rarr; Instagram Account</strong>.
        </li>
        <li>
          Locate the connected Instagram Professional account you want to remove and click{" "}
          <strong className="text-black">Disconnect</strong>.
        </li>
        <li>
          Disconnecting immediately deletes the AES-256-GCM encrypted Instagram OAuth access token
          and removes automation rules associated with that Instagram account from our database.
        </li>
      </ol>
    ),
  },
  {
    id: "revoke-meta-permissions",
    title: "Step 2: Revoke Access in Instagram Settings",
    content: (
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Open the Instagram app or website and go to{" "}
          <strong className="text-black">Settings &rarr; Apps and Websites</strong>.
        </li>
        <li>
          Select <strong className="text-black">{SITE_NAME}</strong> under active authorizations and
          click <strong className="text-black">Remove</strong> to revoke all Instagram Graph API
          permissions at Meta.
        </li>
      </ol>
    ),
  },
  {
    id: "permanent-account-deletion",
    title: "Step 3: Permanent Account & Data Deletion Request",
    content: (
      <>
        <p>
          Deleting your Clerk account removes your {SITE_NAME} user profile, connected Instagram
          accounts, automation rules, and activity logs via our account-deletion webhook.
        </p>
        <p>
          If you want us to verify or manually process a permanent deletion of your workspace and
          logs, email {LEGAL_ENTITY_NAME} at{" "}
          <a
            href={`mailto:${BUSINESS_EMAIL}?subject=ReachWave%20Data%20Deletion%20Request`}
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            {BUSINESS_EMAIL}
          </a>{" "}
          from your registered email address and include your Instagram{" "}
          <code className="rounded bg-black/5 px-1 py-0.5 text-xs">@username</code>. We process
          verified deletion requests promptly and confirm completion by email.
        </p>
      </>
    ),
  },
  createLegalBusinessInfoSection(),
];

export default function DataDeletionPage() {
  return (
    <LegalDocumentLayout
      badge="Privacy & Control"
      title="Data Deletion Instructions"
      subtitle="How to disconnect your Instagram Professional account, revoke Meta permissions, and permanently delete your ReachWave workspace data."
      lastUpdated="December 2026"
      activePage="data-deletion"
      sections={DATA_DELETION_SECTIONS}
    />
  );
}
