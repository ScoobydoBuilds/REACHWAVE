"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Plus,
  Send,
  Workflow,
} from "lucide-react";
import { useMemo } from "react";
import { InstagramMark, ReachwaveLogoMark } from "../../components/ReachwaveVisuals";
import { useDashboardData } from "../../components/dashboard/DashboardDataContext";
import type { ExecutionStatus } from "../../lib/api";

const STATUS_STYLES: Record<ExecutionStatus, { label: string; badgeClass: string }> = {
  SUCCESS: { label: "DM Sent", badgeClass: "bg-[#e7faef] text-[#065f46]" },
  FAILED: { label: "Failed", badgeClass: "bg-[#fef2f2] text-[#991b1b]" },
  SKIPPED: { label: "Skipped", badgeClass: "bg-[#fff8dc] text-[#9a6b00]" },
  ELIGIBLE: { label: "Processing", badgeClass: "bg-[#dceeff] text-[#175fd9]" },
};

export default function DashboardOverviewPage() {
  const { user } = useUser();
  const {
    accounts,
    automations,
    activity,
    activitySummary,
    isLoading,
    connectInstagram,
    isConnectingInstagram,
    retryWebhookSetup,
    openCreateModal,
    openEditModal,
  } = useDashboardData();

  const activeCount = useMemo(
    () => automations.filter((rule) => rule.isActive).length,
    [automations],
  );

  const primaryAccount = accounts[0] ?? null;
  const recentRules = automations.slice(0, 4);
  const recentActivity = activity.slice(0, 4);
  const firstName =
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "Creator";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-[26px] border border-black/15 bg-gradient-to-br from-[#dceeff] via-[#eef6ff] to-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white py-1 pr-3 pl-1.5 text-[11px] font-bold tracking-wide text-black/75 uppercase">
            <ReachwaveLogoMark size={18} />
            Creator Workspace
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 max-w-[540px] text-sm font-medium text-black/65">
            {accounts.length === 0
              ? "Connect your Instagram Professional account to turn comments into automated DMs."
              : `${activeCount} of ${automations.length} automation rules currently active across ${accounts.length} Instagram ${accounts.length === 1 ? "account" : "accounts"}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {accounts.length === 0 && (
            <button
              type="button"
              onClick={connectInstagram}
              disabled={isConnectingInstagram}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#dceeff] disabled:opacity-60"
            >
              <InstagramMark className="h-4 w-4" />
              {isConnectingInstagram ? "Connecting..." : "Connect Instagram"}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Automation
          </button>
        </div>
      </section>

      {/* KPI Metrics Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-black/55 uppercase">
              Total Automations
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dceeff] text-[#175fd9]">
              <Workflow className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-black">
            {isLoading ? "…" : automations.length}
          </p>
          <p className="mt-1 text-xs font-medium text-black/55">
            {automations.length === 0 ? "No rules created yet" : "Configured reply flows"}
          </p>
        </div>

        <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-black/55 uppercase">
              Active Automations
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7faef] text-[#0b7a44]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-black">
            {isLoading ? "…" : activeCount}
          </p>
          <p className="mt-1 text-xs font-medium text-black/55">
            {automations.length === 0
              ? "Waiting for first rule"
              : `${automations.length - activeCount} paused`}
          </p>
        </div>

        <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-black/55 uppercase">
              Comments Processed
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3eaff] text-[#6d28d9]">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-black">
            {isLoading ? "…" : activitySummary.totalProcessed}
          </p>
          <p className="mt-1 text-xs font-medium text-black/55">
            {activitySummary.totalProcessed === 0
              ? "No matched comments yet"
              : `${activitySummary.failed} failed · ${activitySummary.skipped} skipped`}
          </p>
        </div>

        <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-black/55 uppercase">
              DMs Sent
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff8dc] text-[#9a6b00]">
              <Send className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-black">
            {isLoading ? "…" : activitySummary.dmsSent}
          </p>
          <p className="mt-1 text-xs font-medium text-black/55">
            {activitySummary.dmsSent === 0
              ? "Waiting for first comment match"
              : "Private replies delivered via Meta"}
          </p>
        </div>
      </section>

      {/* Main Content Grid: Instagram Connection + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Instagram Connection Status */}
        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-black">
                Instagram Connection
              </h3>
              <p className="text-xs font-medium text-black/55">
                Professional account &amp; webhook delivery status
              </p>
            </div>
            <Link
              href="/dashboard/instagram"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#175fd9] hover:underline"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="mt-6 space-y-3">
              <div className="h-16 animate-pulse rounded-2xl bg-black/5" />
              <div className="h-10 animate-pulse rounded-2xl bg-black/5" />
            </div>
          ) : !primaryAccount ? (
            <div className="mt-6 rounded-2xl border border-dashed border-black/20 bg-[#f8fbff] p-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#dceeff] text-black">
                <InstagramMark className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-black">
                No Instagram account connected
              </p>
              <p className="mt-1 text-xs leading-relaxed text-black/60">
                Authorize your Instagram Creator or Business account via Meta Unified
                Login (no Facebook Page needed).
              </p>
              <button
                type="button"
                onClick={connectInstagram}
                disabled={isConnectingInstagram}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
              >
                {isConnectingInstagram ? "Redirecting to Meta..." : "Connect Instagram"}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-2xl border border-black/10 bg-[#f9fbff] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {acc.profilePictureUrl ? (
                        <img
                          src={acc.profilePictureUrl}
                          alt={acc.username}
                          className="h-10 w-10 shrink-0 rounded-full border border-black/15 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 bg-[#dceeff] text-sm font-bold text-black">
                          @
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-black">
                          @{acc.username}
                        </p>
                        <p className="text-[11px] font-medium text-black/55">
                          {acc._count?.automationRules ?? 0}{" "}
                          {(acc._count?.automationRules ?? 0) === 1 ? "rule" : "rules"} linked
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        acc.isActive
                          ? "bg-[#e7faef] text-[#065f46]"
                          : "bg-[#fef2f2] text-[#991b1b]"
                      }`}
                    >
                      {acc.isActive ? "Connected" : "Inactive"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-2.5 text-[11px]">
                    <span
                      className={`font-bold ${
                        acc.webhookSubscribed ? "text-[#065f46]" : "text-[#b45309]"
                      }`}
                    >
                      {acc.webhookSubscribed
                        ? "● Comment Webhooks Active"
                        : "● Webhook Setup Pending"}
                    </span>

                    {!acc.webhookSubscribed && (
                      <button
                        type="button"
                        onClick={() => retryWebhookSetup(acc.id)}
                        className="cursor-pointer font-bold text-[#175fd9] hover:underline"
                      >
                        Retry Setup
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Automation Activity & Quick Rule Access */}
        <section className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-black">
                Recent Automation Activity
              </h3>
              <p className="text-xs font-medium text-black/55">
                Live webhook comment matches and DM dispatches
              </p>
            </div>
            <Link
              href="/dashboard/activity"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#175fd9] hover:underline"
            >
              View Activity
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="mt-5 space-y-2.5">
              <div className="h-14 animate-pulse rounded-2xl bg-black/5" />
              <div className="h-14 animate-pulse rounded-2xl bg-black/5" />
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-black/15 bg-[#f8fbff] p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#dceeff] text-[#175fd9]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-black">
                    No DM execution events recorded yet
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-black/60">
                    When someone comments a matching keyword on your Instagram posts, real-time
                    DM deliveries and error statuses will show up here automatically.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-2">
              {recentActivity.map((item) => {
                const badge = STATUS_STYLES[item.status] || STATUS_STYLES.ELIGIBLE;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f9fbff] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-black">
                        {item.automationRule?.name || "Automation Rule"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-black/55">
                        {item.commenterUsername
                          ? `@${item.commenterUsername.replace(/^@/, "")} · `
                          : item.automationRule?.instagramAccount?.username
                            ? `@${item.automationRule.instagramAccount.username} · `
                            : ""}
                        Comment #{item.commentId.slice(-8)} ·{" "}
                        {new Date(item.executedAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Configured Rules Snapshot */}
          <div className="mt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold tracking-wide text-black/55 uppercase">
                Configured Automations
              </p>
              <Link
                href="/dashboard/automations"
                className="text-xs font-bold text-black/70 hover:text-black"
              >
                All rules &rarr;
              </Link>
            </div>

            {isLoading ? (
              <div className="mt-3 space-y-2">
                <div className="h-12 animate-pulse rounded-xl bg-black/5" />
                <div className="h-12 animate-pulse rounded-xl bg-black/5" />
              </div>
            ) : recentRules.length === 0 ? (
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-3.5">
                <p className="text-xs font-medium text-black/60">
                  You haven&apos;t created any automation rules yet.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="cursor-pointer rounded-full bg-black px-3.5 py-1.5 text-xs font-bold text-white hover:bg-black/85"
                >
                  + Add Rule
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {recentRules.map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => openEditModal(rule)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 text-left transition-colors hover:bg-[#f5f9ff]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-black">
                        {rule.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-black/55">
                        {rule.instagramAccount ? `@${rule.instagramAccount.username} · ` : ""}
                        {rule.matchType === "ANY_COMMENT"
                          ? "Any comment"
                          : rule.keywords.slice(0, 3).join(", ")}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        rule.isActive
                          ? "bg-[#e7faef] text-[#065f46]"
                          : "bg-black/10 text-black/60"
                      }`}
                    >
                      {rule.isActive ? "Active" : "Paused"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
