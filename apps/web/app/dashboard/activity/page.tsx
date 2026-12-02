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
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { InstagramMark } from "../../../components/ReachwaveVisuals";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";
import {
  useApiClient,
  type ActivityExecution,
  type ExecutionStatus,
} from "../../../lib/api";

type StatusFilter = "all" | "SUCCESS" | "SKIPPED" | "FAILED";

const STATUS_BADGES: {
  id: StatusFilter;
  label: string;
  pillClass: string;
  icon: ComponentType<{ className?: string }>;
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

const EXECUTION_STATUS_UI: Record<
  ExecutionStatus,
  { label: string; badgeClass: string; icon: ComponentType<{ className?: string }> }
> = {
  SUCCESS: {
    label: "Delivered",
    badgeClass: "bg-[#e7faef] text-[#065f46]",
    icon: CheckCircle2,
  },
  SKIPPED: {
    label: "Skipped",
    badgeClass: "bg-[#fff8dc] text-[#9a6b00]",
    icon: SkipForward,
  },
  FAILED: {
    label: "Failed",
    badgeClass: "bg-[#fef2f2] text-[#991b1b]",
    icon: AlertCircle,
  },
  ELIGIBLE: {
    label: "Processing",
    badgeClass: "bg-[#dceeff] text-[#175fd9]",
    icon: Clock,
  },
};

export default function ActivityPage() {
  const {
    accounts,
    activity,
    activitySummary,
    isLoading,
    isRefreshing,
    refreshAll,
  } = useDashboardData();
  const { getActivity } = useApiClient();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [filteredRemote, setFilteredRemote] = useState<ActivityExecution[] | null>(null);
  const [isFilterLoading, setIsFilterLoading] = useState(false);

  const isFiltered = statusFilter !== "all" || accountFilter !== "all";

  useEffect(() => {
    if (!isFiltered) {
      setFilteredRemote(null);
      setIsFilterLoading(false);
      return;
    }

    let cancelled = false;
    setIsFilterLoading(true);
    getActivity({
      status: statusFilter === "all" ? undefined : statusFilter,
      instagramAccountId: accountFilter === "all" ? undefined : accountFilter,
      limit: 100,
    })
      .then((res) => {
        if (!cancelled) {
          setFilteredRemote(res.data || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFilteredRemote(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsFilterLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accountFilter, getActivity, isFiltered, statusFilter, activity]);

  const displayedActivity = useMemo(() => {
    if (!isFiltered) return activity;
    if (filteredRemote !== null) return filteredRemote;
    return activity.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      const itemAccountId =
        item.instagramAccountId || item.automationRule?.instagramAccountId;
      if (accountFilter !== "all" && itemAccountId !== accountFilter) return false;
      return true;
    });
  }, [accountFilter, activity, filteredRemote, isFiltered, statusFilter]);

  const showLoading = isLoading || isFilterLoading;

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

      {/* Status Legend + Workspace Totals */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e7faef] text-[#065f46]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-black uppercase">Delivered</p>
              <p className="text-xs text-black/60">
                Private reply sent via Meta Graph API
              </p>
            </div>
          </div>
          <span className="text-lg font-extrabold text-black">
            {isLoading ? "…" : activitySummary.dmsSent}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff8dc] text-[#9a6b00]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-black uppercase">Skipped</p>
              <p className="text-xs text-black/60">
                Filtered by cooldown or duplicate guard
              </p>
            </div>
          </div>
          <span className="text-lg font-extrabold text-black">
            {isLoading ? "…" : activitySummary.skipped}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fef2f2] text-[#991b1b]">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-black uppercase">Failed</p>
              <p className="text-xs text-black/60">
                Rate limit or Meta delivery rejection
              </p>
            </div>
          </div>
          <span className="text-lg font-extrabold text-black">
            {isLoading ? "…" : activitySummary.failed}
          </span>
        </div>
      </div>

      {/* Activity Table Container */}
      <section className="overflow-hidden rounded-[26px] border border-black/10 bg-white shadow-xs">
        <div className="hidden grid-cols-[1.4fr_1.1fr_0.9fr_1fr] gap-4 border-b border-black/10 bg-[#f7faff] px-6 py-3.5 text-[11px] font-bold tracking-wider text-black/55 uppercase md:grid">
          <span>Commenter</span>
          <span>Automation Rule</span>
          <span>Timestamp</span>
          <span>Delivery Status</span>
        </div>

        {showLoading ? (
          <div className="space-y-2.5 p-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-black/5" />
            ))}
          </div>
        ) : displayedActivity.length === 0 ? (
          <div className="p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dceeff] text-[#175fd9]">
              <Activity className="h-6 w-6" aria-hidden="true" />
            </span>

            <h3 className="mt-4 text-base font-extrabold text-black sm:text-lg">
              {isFiltered
                ? "No execution events match these filters"
                : "No execution log entries yet"}
            </h3>

            <p className="mx-auto mt-1.5 max-w-[520px] text-sm leading-relaxed text-black/60">
              {accounts.length === 0
                ? "Connect an Instagram account and activate a rule to start receiving live comments."
                : isFiltered
                  ? "Try switching the status tab or selecting another connected Instagram account."
                  : "Once commenters trigger one of your active automation rules on Instagram, every DM dispatch and failure reason appears here."}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              {isFiltered ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setAccountFilter("all");
                  }}
                  className="cursor-pointer rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white hover:bg-black/85"
                >
                  Clear Filters
                </button>
              ) : accounts.length === 0 ? (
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
                {isRefreshing ? "Refreshing..." : "Refresh Activity"}
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-black/10">
            {displayedActivity.map((item) => {
              const statusUi =
                EXECUTION_STATUS_UI[item.status] || EXECUTION_STATUS_UI.ELIGIBLE;
              const StatusIcon = statusUi.icon;
              const username = item.automationRule?.instagramAccount?.username;
              const executedDate = new Date(item.executedAt);

              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-[#fafcff] md:grid-cols-[1.4fr_1.1fr_0.9fr_1fr] md:items-center md:gap-4 md:px-6"
                >
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-bold text-black"
                      title={
                        item.commenterUsername
                          ? `@${item.commenterUsername.replace(/^@/, "")}`
                          : item.commentId
                      }
                    >
                      {item.commenterUsername
                        ? `@${item.commenterUsername.replace(/^@/, "")}`
                        : `Comment #${item.commentId.slice(-10)}`}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-black/55">
                      {item.commenterUsername
                        ? `Comment #${item.commentId.slice(-10)}`
                        : `Commenter ID: ${item.commenterId}`}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-black">
                      {item.automationRule?.name || "Deleted automation"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-black/55">
                      {username ? `@${username}` : "Instagram Account"}
                    </p>
                  </div>

                  <div className="text-xs font-medium text-black/65">
                    <p>{executedDate.toLocaleDateString()}</p>
                    <p className="text-black/45">{executedDate.toLocaleTimeString()}</p>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusUi.badgeClass}`}
                    >
                      <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {statusUi.label}
                    </span>
                    {item.skipReason ? (
                      <p
                        className="truncate text-[11px] font-medium text-[#991b1b]"
                        title={item.skipReason}
                      >
                        {item.skipReason}
                      </p>
                    ) : item.messageId ? (
                      <p
                        className="truncate text-[11px] font-medium text-black/50"
                        title={item.messageId}
                      >
                        Msg #{item.messageId.slice(-10)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
