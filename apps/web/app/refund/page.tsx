import type { Metadata } from "next";
import { createLegalBusinessInfoSection } from "../../components/LegalBusinessInfo";
import { LegalDocumentLayout, type LegalSection } from "../../components/LegalDocumentLayout";
import { BUSINESS_EMAIL, BUSINESS_PHONE, LEGAL_ENTITY_NAME, SITE_NAME } from "../../lib/site";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Subscription cancellation rules and refund request instructions for ReachWave Creator Pro (operated by VEKKTOR).",
  alternates: { canonical: "/refund" },
};

const REFUND_SECTIONS: LegalSection[] = [
  {
    id: "plans-overview",
    title: "Plans & INR Pricing",
    content: (
      <p>
        {SITE_NAME} (operated by {LEGAL_ENTITY_NAME}) provides a Free Starter plan (&#8377;0, up to
        1 Instagram account) and a paid <strong className="text-black">Creator Pro</strong> plan
        (&#8377;50/month in INR, up to 5 Instagram accounts). Payments are processed in Indian Rupees
        via Razorpay.
      </p>
    ),
  },
  {
    id: "cancellation",
    title: "Subscription Cancellation",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          You may cancel your Creator Pro subscription at any time before your next 30-day billing
          cycle.
        </li>
        <li>
          Your Creator Pro features remain available through the end of the current paid period, after
          which your workspace automatically returns to the Free Starter tier with no further charges.
        </li>
      </ul>
    ),
  },
  {
    id: "refund-eligibility",
    title: "Refund Requests",
    content: (
      <>
        <p>
          If you experience an accidental duplicate charge, a payment debit where your Creator Pro
          upgrade did not activate, or another verified billing issue, please contact{" "}
          {LEGAL_ENTITY_NAME} within 7 days of the transaction:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-black">Email:</strong>{" "}
            <a
              href={`mailto:${BUSINESS_EMAIL}?subject=ReachWave%20Refund%20Request`}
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
        </ul>
        <p>
          Include your registered account email and Razorpay payment or order ID so we can verify
          the transaction and process any approved refund back to the original payment method.
        </p>
      </>
    ),
  },
  createLegalBusinessInfoSection(),
];

export default function RefundPolicyPage() {
  return (
    <LegalDocumentLayout
      badge="Billing & Refunds"
      title="Refund & Cancellation Policy"
      subtitle="Clear cancellation rules and billing support instructions for ReachWave Creator Pro subscriptions operated by VEKKTOR."
      lastUpdated="December 2026"
      activePage="refund"
      sections={REFUND_SECTIONS}
    />
  );
}
