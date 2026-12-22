import type { Metadata } from "next";
import Link from "next/link";
import { LegalBusinessInfoBlock } from "../../components/LegalBusinessInfo";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";
import { BUSINESS_EMAIL, BUSINESS_PHONE, LEGAL_ENTITY_NAME, SITE_NAME } from "../../lib/site";

export const metadata: Metadata = {
  title: "Contact & Legal Information",
  description:
    "Official contact details, response window, and registered business information for ReachWave (operated by VEKKTOR).",
  alternates: { canonical: "/contact" },
};

const CONTACT_SECTIONS: LegalSection[] = [
  {
    id: "reach-us",
    title: "How to Contact Us",
    content: (
      <>
        <p>
          For customer support, Meta App Review or business verification inquiries, privacy/data
          deletion requests, or billing questions regarding {SITE_NAME}, reach out directly to{" "}
          {LEGAL_ENTITY_NAME}:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Email:</strong>{" "}
            <a
              href={`mailto:${BUSINESS_EMAIL}`}
              className="font-bold text-[#175fd9] underline underline-offset-2"
            >
              {BUSINESS_EMAIL}
            </a>
          </li>
          <li>
            <strong className="text-black">Phone:</strong>{" "}
            <a href="tel:+917566115731" className="font-bold text-black underline underline-offset-2">
              {BUSINESS_PHONE}
            </a>
          </li>
          <li>
            <strong className="text-black">Expected Response Window:</strong> 2&ndash;3 business
            days.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "legal-business-info",
    title: "Legal & Business Information",
    content: <LegalBusinessInfoBlock />,
  },
  {
    id: "helpful-links",
    title: "Policy & Help Resources",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <Link href="/privacy" className="font-bold text-[#175fd9] underline underline-offset-2">
            Privacy Policy
          </Link>{" "}
          &mdash; How data is collected, encrypted, and used.
        </li>
        <li>
          <Link href="/terms" className="font-bold text-[#175fd9] underline underline-offset-2">
            Terms of Service
          </Link>{" "}
          &mdash; Platform rules and Creator Pro INR subscription terms.
        </li>
        <li>
          <Link
            href="/data-deletion"
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            Data Deletion Instructions
          </Link>{" "}
          &mdash; How to disconnect Instagram and delete your workspace.
        </li>
        <li>
          <Link href="/refund" className="font-bold text-[#175fd9] underline underline-offset-2">
            Refund &amp; Cancellation Policy
          </Link>{" "}
          &mdash; How to cancel or request a billing refund.
        </li>
        <li>
          <Link href="/support" className="font-bold text-[#175fd9] underline underline-offset-2">
            Support &amp; Onboarding Help
          </Link>{" "}
          &mdash; Instagram Professional account setup and webhook troubleshooting.
        </li>
      </ul>
    ),
  },
];

export default function ContactPage() {
  return (
    <LegalDocumentLayout
      badge="Contact & Legal"
      title="Contact Us"
      subtitle="Verified operator details, support contact information, and legal policies for ReachWave (operated by VEKKTOR)."
      lastUpdated="December 2026"
      activePage="contact"
      sections={CONTACT_SECTIONS}
    />
  );
}
