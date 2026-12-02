"use client";

import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { ArrowRight, KeyRound, LogOut, Shield, Sliders, UserCircle2 } from "lucide-react";
import { useState } from "react";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";

export default function SettingsPage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const { accounts, automations } = useDashboardData();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut({ redirectUrl: "/" });
    } catch {
      setIsSigningOut(false);
    }
  };

  const primaryEmail = user?.primaryEmailAddress?.emailAddress || "Not available";

  return (
    <div className="space-y-6">
      {/* Clerk Profile & Security Card */}
      <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#dceeff] text-black">
              <UserCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-black">
                Account &amp; Authentication
              </h2>
              <p className="text-xs font-medium text-black/55">
                Managed securely through Clerk authentication
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openUserProfile()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-black/85"
            >
              Manage Account in Clerk
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#fca5a5] bg-white px-4 py-2.5 text-xs font-bold text-[#dc2626] transition-colors hover:bg-[#fef2f2] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {isSigningOut ? "Signing out..." : "Log out"}
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#f8fbff] p-4">
            <p className="text-[11px] font-bold tracking-wider text-black/45 uppercase">
              Full Name
            </p>
            <p className="mt-1.5 text-sm font-bold text-black">
              {!isLoaded
                ? "Loading..."
                : user?.fullName || user?.firstName || "Not set"}
            </p>
          </div>

          <div className="rounded-2xl bg-[#f8fbff] p-4">
            <p className="text-[11px] font-bold tracking-wider text-black/45 uppercase">
              Primary Email
            </p>
            <p className="mt-1.5 truncate text-sm font-bold text-black">
              {!isLoaded ? "Loading..." : primaryEmail}
            </p>
          </div>

          <div className="rounded-2xl bg-[#f8fbff] p-4">
            <p className="text-[11px] font-bold tracking-wider text-black/45 uppercase">
              Session Security
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#065f46]">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Clerk Protected Session
            </p>
          </div>
        </div>
      </section>

      {/* Workspace Summary & Per-Rule Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e9ccff]/60 text-black">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-black">
                Automation Behavior Settings
              </h3>
              <p className="text-xs text-black/55">
                Configured individually on each rule
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-black/70">
            Cooldown durations, case sensitivity, exclude keywords, post targeting,
            and priority scoring are configured per rule so different Reels can run
            tailored reply behavior simultaneously.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/dashboard/automations"
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#dceeff]"
            >
              Configure Rules ({automations.length})
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e7faef] text-[#065f46]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-black">
                Connected Accounts Overview
              </h3>
              <p className="text-xs text-black/55">
                Meta OAuth permissions &amp; webhook tokens
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-black/70">
            You currently have{" "}
            <strong className="text-black">{accounts.length}</strong> connected
            Instagram {accounts.length === 1 ? "account" : "accounts"}. Token
            verification and webhook subscriptions can be managed directly from your
            Instagram Account settings.
          </p>

          <div className="mt-5">
            <Link
              href="/dashboard/instagram"
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#dceeff]"
            >
              Instagram Account Settings
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
