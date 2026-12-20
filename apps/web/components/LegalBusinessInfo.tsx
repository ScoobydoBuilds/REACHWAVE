import {
  BUSINESS_EMAIL,
  BUSINESS_PHONE,
  BUSINESS_TYPE,
  LEGAL_ENTITY_NAME,
  PRODUCTION_DOMAIN,
  REGISTERED_ADDRESS,
  SITE_NAME,
  UDYAM_REGISTRATION_NO,
} from "../lib/site";
import type { LegalSection } from "./LegalDocumentLayout";

export function LegalBusinessInfoBlock() {
  return (
    <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-black/15 bg-[#f6f9ff] p-4 text-sm sm:grid-cols-2">
      <div>
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Service Name
        </dt>
        <dd className="mt-0.5 font-bold text-black">{SITE_NAME}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Operated By
        </dt>
        <dd className="mt-0.5 font-bold text-black">
          {LEGAL_ENTITY_NAME} ({BUSINESS_TYPE} &middot; Udyam Reg. No.: {UDYAM_REGISTRATION_NO})
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Registered Address
        </dt>
        <dd className="mt-0.5 font-medium text-black/85">{REGISTERED_ADDRESS}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Email
        </dt>
        <dd className="mt-0.5">
          <a
            href={`mailto:${BUSINESS_EMAIL}`}
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            {BUSINESS_EMAIL}
          </a>
        </dd>
      </div>
      <div>
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Phone
        </dt>
        <dd className="mt-0.5">
          <a
            href="tel:+917566115731"
            className="font-bold text-black underline underline-offset-2"
          >
            {BUSINESS_PHONE}
          </a>
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-[11px] font-extrabold tracking-wide text-black/50 uppercase">
          Website
        </dt>
        <dd className="mt-0.5">
          <a
            href={PRODUCTION_DOMAIN}
            className="font-bold text-[#175fd9] underline underline-offset-2"
          >
            {PRODUCTION_DOMAIN}
          </a>
        </dd>
      </div>
    </dl>
  );
}

export function createLegalBusinessInfoSection(): LegalSection {
  return {
    id: "legal-business-info",
    title: "Legal & Business Information",
    content: <LegalBusinessInfoBlock />,
  };
}
