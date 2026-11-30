"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Circle,
  HelpCircle,
  Server,
} from "lucide-react";
import { useState } from "react";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";
import { ApiError, useApiClient } from "../../../lib/api";

const TROUBLESHOOTING_ITEMS = [
  {
    q: "Why does Meta require an Instagram Professional account?",
    a: "Instagram Graph API webhooks and private comment-to-DM replies only work with Creator or Business Instagram accounts. Personal accounts must be switched in Instagram Settings first.",
  },
  {
    q: "What if Webhook Setup shows Pending?",
    a: "Open the Instagram Account page and click Retry Webhooks. If Meta rejected the subscription, reconnecting via Meta Unified Login ensures all required comment and messaging scopes are granted.",
  },
  {
    q: "How does Reachwave prevent duplicate DMs?",
    a: "Each incoming comment webhook acquires an atomic CommentReplyLock in PostgreSQL (1 DM per comment ID). You can also add a per-user cooldown on any automation rule.",
  },
];

export default function SupportPage() {
  const { accounts, automations } = useDashboardData();
  const { getApiHealth } = useApiClient();

  const [healthResult, setHealthResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const hasIg = accounts.length > 0;
  const hasWebhook = accounts.some((acc) => acc.isActive && acc.webhookSubscribed);
  const hasActiveRule = automations.some((rule) => rule.isActive);

  const checklist = [
    {
      label: "Account authenticated via Clerk",
      done: true,
      href: "/dashboard/settings",
    },
    {
      label: "Connect an Instagram Professional account",
      done: hasIg,
      href: "/dashboard/instagram",
    },
    {
      label: "Verify active comment webhooks",
      done: hasWebhook,
      href: "/dashboard/instagram",
    },
    {
      label: "Enable at least one automation rule",
      done: hasActiveRule,
      href: "/dashboard/automations",
    },
  ];

  const handleCheckHealth = async () => {
    try {
      setCheckingHealth(true);
      const res = await getApiHealth();
      setHealthResult({
        ok: true,
        text: `${res.message} (${new Date(res.timestamp).toLocaleTimeString()})`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not reach backend API";
      setHealthResult({ ok: false, text: msg });
    } finally {
      setCheckingHealth(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Setup Checklist */}
        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#dceeff] text-[#175fd9]">
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-black">
                Onboarding Readiness Checklist
              </h2>
              <p className="text-xs text-black/55">
                Live status across your Reachwave setup
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {checklist.map((step) => (
              <Link
                key={step.label}
                href={step.href}
                className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f8fbff] px-4 py-3 transition-colors hover:bg-[#dceeff]/65"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-black">
                  {step.done ? (
                    <CheckCircle2
                      className="h-4.5 w-4.5 shrink-0 text-[#0e8a4e]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-4.5 w-4.5 shrink-0 text-black/30"
                      aria-hidden="true"
                    />
                  )}
                  <span className={step.done ? "text-black" : "text-black/75"}>
                    {step.label}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-black/45" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* Backend API Connection Diagnostics */}
        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#e7faef] text-[#065f46]">
              <Server className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-black">
                API Connection Check
              </h2>
              <p className="text-xs text-black/55">
                Verify connectivity to your Reachwave automation server
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-black/65">
            Run a live health check against the configured API endpoint (
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">
              {process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}
            </code>
            ) if accounts or rules fail to load.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheckHealth}
              disabled={checkingHealth}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              {checkingHealth ? "Checking..." : "Run API Health Check"}
            </button>
          </div>

          {healthResult && (
            <div
              className={`mt-4 rounded-2xl border px-4 py-3 text-xs font-semibold ${
                healthResult.ok
                  ? "border-[#10b981]/40 bg-[#ecfdf5] text-[#065f46]"
                  : "border-[#ef4444]/40 bg-[#fef2f2] text-[#991b1b]"
              }`}
            >
              {healthResult.text}
            </div>
          )}
        </section>
      </div>

      {/* Troubleshooting Guides */}
      <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-black">Common Setup Questions</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {TROUBLESHOOTING_ITEMS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-black/10 bg-[#f9fbff] p-4"
            >
              <p className="text-sm font-bold text-black">{item.q}</p>
              <p className="mt-2 text-xs leading-relaxed text-black/65">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
