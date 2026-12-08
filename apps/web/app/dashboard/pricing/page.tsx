"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ReachwavePricingSection } from "../../../components/ReachwaveSaasSections";

export default function DashboardPricingPage() {
  return (
    <div className="rounded-[26px] border border-black/10 bg-white shadow-xs">
      <ReachwavePricingSection
        headingClassName="font-[var(--font-display)] font-extrabold tracking-[-0.03em] text-black uppercase"
        ctaSlot={
          <Link
            href="/dashboard/instagram"
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-black bg-[#ffd731] px-5 py-2.5 text-sm font-extrabold text-black shadow-[3px_4px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <span>Manage Instagram Accounts</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />
    </div>
  );
}
