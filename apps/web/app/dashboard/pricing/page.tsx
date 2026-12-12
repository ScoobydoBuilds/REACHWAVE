"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Ticket } from "lucide-react";
import { useState } from "react";
import { ReachwavePricingSection } from "../../../components/ReachwaveSaasSections";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";
import { RazorpayCheckoutButton } from "../../../components/payments/RazorpayCheckoutButton";
import { ApiError } from "../../../lib/api";

export default function DashboardPricingPage() {
  const {
    planTier,
    accountLimit,
    accounts,
    redeemCouponCode,
    refreshAll,
    setSuccessBanner,
    maintenanceMode,
  } = useDashboardData();
  const [couponInput, setCouponInput] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleRedeem = async () => {
    const trimmed = couponInput.trim();
    if (!trimmed) return;
    try {
      setRedeeming(true);
      setFeedback(null);
      await redeemCouponCode(trimmed);
      setCouponInput("");
      setFeedback({
        ok: true,
        message: "Creator Pro activated! You can now connect up to 5 Instagram accounts.",
      });
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof ApiError ? err.message : "Could not apply coupon code",
      });
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Current Plan, Razorpay Upgrade & Promo Code Redemption */}
      <section className="flex flex-col justify-between gap-4 rounded-[26px] border-[1.5px] border-black bg-[#f8fbff] p-6 shadow-[4px_5px_0_#000] lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#55db9c] px-3 py-0.5 text-[11px] font-extrabold text-black uppercase">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Active Plan: {planTier === "PRO" ? "Creator Pro (₹50)" : "Creator Starter (₹0)"}
          </span>
          <p className="mt-2 text-sm font-bold text-black/80">
            Using {accounts.length} of {accountLimit} allowed Instagram{" "}
            {accountLimit === 1 ? "account" : "accounts"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {planTier !== "PRO" && (
            <RazorpayCheckoutButton
              amountPaise={5000}
              disabled={maintenanceMode}
              onSuccess={async (msg) => {
                setFeedback({ ok: true, message: msg });
                setSuccessBanner(msg);
                await refreshAll();
              }}
              onError={(msg) => setFeedback({ ok: false, message: msg })}
            />
          )}

          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0 text-black/60" aria-hidden="true" />
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Have a promo code?"
              disabled={redeeming || maintenanceMode}
              className="rounded-full border-[1.5px] border-black bg-white px-4 py-2 text-xs font-bold text-black uppercase placeholder:normal-case"
            />
            <button
              type="button"
              onClick={() => void handleRedeem()}
              disabled={redeeming || !couponInput.trim() || maintenanceMode}
              className="cursor-pointer rounded-full border-[1.5px] border-black bg-black px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
            >
              {redeeming ? "Applying..." : "Apply Code"}
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl border-[1.5px] border-black px-4 py-3 text-xs font-extrabold ${
            feedback.ok ? "bg-[#e7faef] text-black" : "bg-[#fff0ea] text-[#b83200]"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="rounded-[26px] border border-black/10 bg-white shadow-xs">
        <ReachwavePricingSection
          headingClassName="font-[var(--font-display)] font-extrabold tracking-[-0.03em] text-black uppercase"
          ctaSlot={
            planTier === "PRO" ? (
              <Link
                href="/dashboard/instagram"
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-black bg-[#55db9c] px-5 py-2.5 text-sm font-extrabold text-black shadow-[3px_4px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                <span>Manage Instagram Accounts</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <RazorpayCheckoutButton
                amountPaise={5000}
                disabled={maintenanceMode}
                onSuccess={async (msg) => {
                  setFeedback({ ok: true, message: msg });
                  setSuccessBanner(msg);
                  await refreshAll();
                }}
                onError={(msg) => setFeedback({ ok: false, message: msg })}
              />
            )
          }
        />
      </div>
    </div>
  );
}
