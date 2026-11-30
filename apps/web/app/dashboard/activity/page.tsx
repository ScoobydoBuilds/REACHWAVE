"use client";

import Link from "next/link";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  SkipForward,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { InstagramMark } from "../../../components/ReachwaveVisuals";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";

type StatusFilter = "all" | "SUCCESS" | "SKIPPED" | "FAILED";

const STATUS_BADGES: {
  id: StatusFilter;
  label: string;
  pillClass: string;
  icon: typeof CheckCircle2;
}[] = [
  { id: "all", label: "All Events", pillClass: "bg-black text-white", icon: Activity },
  {
    id: "SUCCESS",
    label: "Delivered",
    pillClass: "bg-[#e7faef] text-[#065f46]",
    icon: CheckCircle2,
  },
  {
    id: "SKIPPED",
    label: "Skipped",
    pillClass: "bg-[#fff8dc] text-[#9a6b00]",
    icon: SkipForward,
  },
  {
    id: "FAILED",
    label: "Failed",
    pillClass: "bg-[#fef2f2] text-[#991b1b]",
    icon: AlertCircle,
  },
];

export default function ActivityPage() {
  const { accounts, automations, refreshAll, isRefreshing } = useDashboardData();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [accountFilter, setAccountFilter] = useState("all");

  const filteredAccounts =
    accountFilter === "all"
      ? accounts
      : accounts.filter((acc) => acc.id === accountFilter);
  const filteredRules =
    accountFilter === "all"
      ? automations
      : automations.filter((rule) => rule.instagramAccountId === accountFilter);
  const activeWebhooksCount = filteredAccounts.filter(
    (acc) => acc.isActive && acc.webhookSubscribed,
  ).length;
  const activeRulesCount = filteredRules.filter((rule) => rule.isActive).length;

  return (
    <div className="space-y-6">
      {/* Top Overview & Filter Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-black">
            Comment &amp; DM Delivery Activity
          </h2>
          <p className="mt-0.5 text-sm text-black/60">
            Track detected Instagram comments, rule matches, and DM delivery status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-2xl border border-black/15 bg-[#f8fbff] p-1">
            {STATUS_BADGES.map((badge) => {
              const active = statusFilter === badge.id;
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => setStatusFilter(badge.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                    active ? "bg-black text-white" : "text-black/70 hover:bg-[#dceeff]"
                  }`}
                >
                  {badge.label}
                </button>
              );
            })}
          </div>

          {accounts.length > 0 && (
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              aria-label="Filter activity by Instagram account"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black focus:outline-none"
            >
              <option value="all">All Accounts</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  @{acc.username}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Status Legend */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e7faef] text-[#065f46]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-black uppercase">Delivered</p>
            <p className="text-xs text-black/60">
              Private reply dispatched once per comment lock
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff8dc] text-[#9a6b00]">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-black uppercase">Skipped</p>
            <p className="text-xs text-black/60">
              Filtered by cooldown, exclude word, or self-comment
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fef2f2] text-[#991b1b]">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-black uppercase">Failed</p>
            <p className="text-xs text-black/60">
              Meta Graph API rejected or expired token error
            </p>
          </div>
        </div>
      </div>

      {/* Activity Table Container + Honest Empty State */}
      <section className="overflow-hidden rounded-[26px] border border-black/10 bg-white shadow-xs">
        <div className="hidden grid-cols-[1.4fr_1.1fr_0.9fr_0.9fr] gap-4 border-b border-black/10 bg-[#f7faff] px-6 py-3.5 text-[11px] font-bold tracking-wider text-black/55 uppercase md:grid">
          <span>Detected Comment</span>
          <span>Automation Rule</span>
          <span>Timestamp</span>
          <span>Delivery Status</span>
        </div>

        <div className="p-8 text-center sm:p-12">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dceeff] text-[#175fd9]">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </span>

          <h3 className="mt-4 text-base font-extrabold text-black sm:text-lg">
            No execution log entries available
          </h3>

          <p className="mx-auto mt-1.5 max-w-[520px] text-sm leading-relaxed text-black/60">
            {accounts.length === 0
              ? "Connect an Instagram account and activate a rule to start receiving live comments."
              : `Selection includes ${activeWebhooksCount} active webhook ${
                  activeWebhooksCount === 1 ? "listener" : "listeners"
                } and ${activeRulesCount} active ${
                  activeRulesCount === 1 ? "rule" : "rules"
                } (filter: ${STATUS_BADGES.find((b) => b.id === statusFilter)?.label}). Webhook executions run automatically, and this feed will populate once an execution history endpoint is connected.`}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {accounts.length === 0 ? (
              <Link
                href="/dashboard/instagram"
                className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white hover:bg-black/85"
              >
                <InstagramMark className="h-4 w-4" />
                Connect Instagram Account
              </Link>
            ) : (
              <Link
                href="/dashboard/automations"
                className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white hover:bg-black/85"
              >
                <Workflow className="h-4 w-4" aria-hidden="true" />
                Review Automations
              </Link>
            )}

            <button
              type="button"
              onClick={refreshAll}
              disabled={isRefreshing}
              className="cursor-pointer rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-bold text-black hover:bg-[#dceeff] disabled:opacity-60"
            >
              {isRefreshing ? "Checking..." : "Refresh Workspace"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
