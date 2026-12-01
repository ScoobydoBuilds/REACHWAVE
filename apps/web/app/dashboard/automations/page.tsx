"use client";

import {
  CheckCircle2,
  Copy,
  Edit3,
  Filter,
  FlaskConical,
  PauseCircle,
  Plus,
  Search,
  Trash2,
  Workflow,
} from "lucide-react";
import { useMemo, useState } from "react";
import { InstagramMark } from "../../../components/ReachwaveVisuals";
import { ConfirmDialog } from "../../../components/dashboard/ConfirmDialog";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";
import { RuleSimulatorModal } from "../../../components/dashboard/RuleSimulatorModal";
import type { AutomationRule, KeywordMatchType } from "../../../lib/api";

const MATCH_LABELS: Record<KeywordMatchType, string> = {
  CONTAINS_WORD: "Contains word",
  EXACT: "Exact match",
  CONTAINS_SUBSTRING: "Substring",
  ANY_COMMENT: "Any comment",
};

type StatusFilter = "all" | "active" | "paused";

export default function AutomationsPage() {
  const {
    accounts,
    automations,
    ruleStats,
    isLoading,
    openCreateModal,
    openEditModal,
    openDuplicateModal,
    toggleAutomationStatus,
    deleteAutomationRule,
    connectInstagram,
    isConnectingInstagram,
  } = useDashboardData();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [ruleToDelete, setRuleToDelete] = useState<AutomationRule | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return automations.filter((rule) => {
      if (statusFilter === "active" && !rule.isActive) return false;
      if (statusFilter === "paused" && rule.isActive) return false;
      if (accountFilter !== "all" && rule.instagramAccountId !== accountFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rule.name.toLowerCase().includes(q) ||
        rule.keywords.some((k) => k.toLowerCase().includes(q)) ||
        rule.dmMessageTemplate.toLowerCase().includes(q) ||
        (rule.instagramAccount?.username.toLowerCase().includes(q) ?? false)
      );
    });
  }, [accountFilter, automations, query, statusFilter]);

  const handleToggle = async (rule: AutomationRule) => {
    try {
      setTogglingId(rule.id);
      await toggleAutomationStatus(rule.id, !rule.isActive);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!ruleToDelete) return;
    try {
      setIsDeleting(true);
      await deleteAutomationRule(ruleToDelete.id);
      setRuleToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Create Button */}
      <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-black">
            Comment-to-DM Automations
          </h2>
          <p className="mt-0.5 text-sm text-black/60">
            Manage triggers, post scope, cooldowns, and private DM responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {accounts.length > 0 && automations.length > 0 && (
            <button
              type="button"
              onClick={() => setSimulatorOpen(true)}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#dceeff]"
            >
              <FlaskConical className="h-4 w-4 text-[#175fd9]" aria-hidden="true" />
              Test Rules
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Automation
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-black/45"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, keyword, or @username..."
            className="w-full rounded-full border border-black/15 bg-white py-2.5 pr-4 pl-10 text-sm font-medium text-black placeholder:text-black/40 focus:border-[#4da2ff] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-black/15 bg-white p-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "paused", label: "Paused" },
              ] as const
            ).map((tab) => {
              const selected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                    selected ? "bg-black text-white" : "text-black/70 hover:bg-[#dceeff]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {accounts.length > 1 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 py-1.5">
              <Filter className="h-3.5 w-3.5 text-black/50" aria-hidden="true" />
              <select
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                aria-label="Filter by Instagram account"
                className="bg-transparent text-xs font-bold text-black focus:outline-none"
              >
                <option value="all">All accounts</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Automations List / Empty States */}
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[22px] border border-black/10 bg-white"
            />
          ))}
        </div>
      ) : automations.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-black/20 bg-white p-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dceeff] text-black">
            <Workflow className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-lg font-extrabold text-black">
            {accounts.length === 0
              ? "Connect Instagram to start automating"
              : "No automations created yet"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-[440px] text-sm text-black/60">
            {accounts.length === 0
              ? "Once an Instagram Professional account is connected, you can create keyword triggers and automatic private replies."
              : "Set up your first keyword rule to automatically DM commenters in under a second."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {accounts.length === 0 ? (
              <button
                type="button"
                onClick={connectInstagram}
                disabled={isConnectingInstagram}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
              >
                <InstagramMark className="h-4 w-4" />
                {isConnectingInstagram ? "Redirecting..." : "Connect Instagram"}
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Automation
              </button>
            )}
          </div>
        </div>
      ) : filteredRules.length === 0 ? (
        <div className="rounded-[26px] border border-black/10 bg-white p-8 text-center">
          <p className="text-sm font-bold text-black">No automations match these filters</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatusFilter("all");
              setAccountFilter("all");
            }}
            className="mt-3 cursor-pointer rounded-full border border-black/15 px-4 py-1.5 text-xs font-bold text-black hover:bg-[#dceeff]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRules.map((rule) => (
            <article
              key={rule.id}
              className="rounded-[24px] border border-black/10 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                {/* Main Info */}
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-extrabold text-black">
                      {rule.name}
                    </h3>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        rule.isActive
                          ? "bg-[#e7faef] text-[#065f46]"
                          : "bg-black/10 text-black/60"
                      }`}
                    >
                      {rule.isActive ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <PauseCircle className="h-3 w-3" aria-hidden="true" />
                      )}
                      {rule.isActive ? "Active" : "Paused"}
                    </span>

                    {rule.instagramAccount && (
                      <span className="rounded-full border border-black/10 bg-[#f4f8ff] px-2.5 py-0.5 text-[11px] font-bold text-black/75">
                        @{rule.instagramAccount.username}
                      </span>
                    )}

                    {rule.priority > 0 && (
                      <span className="rounded-full bg-[#ffd731]/65 px-2.5 py-0.5 text-[11px] font-bold text-black">
                        Priority {rule.priority}
                      </span>
                    )}

                    {rule.dmCtaLabel && rule.dmCtaUrl && (
                      <span className="rounded-full bg-[#dceeff] px-2.5 py-0.5 text-[11px] font-bold text-[#175fd9]">
                        Button: {rule.dmCtaLabel}
                      </span>
                    )}
                  </div>

                  {/* Metadata Columns: Post, Keyword, Activity */}
                  <div className="grid grid-cols-1 gap-3 pt-1 text-xs sm:grid-cols-3">
                    {/* Selected Post */}
                    <div className="rounded-xl bg-[#f8fbff] px-3 py-2.5">
                      <p className="text-[10px] font-bold tracking-wide text-black/45 uppercase">
                        Selected Post
                      </p>
                      <p className="mt-1 font-semibold text-black">
                        {rule.targetType === "SPECIFIC_POSTS"
                          ? `${rule.targetPostIds.length} Specific ${
                              rule.targetPostIds.length === 1 ? "Post" : "Posts"
                            }`
                          : "All Posts & Reels"}
                      </p>
                    </div>

                    {/* Keyword & Match Mode */}
                    <div className="rounded-xl bg-[#f8fbff] px-3 py-2.5">
                      <p className="text-[10px] font-bold tracking-wide text-black/45 uppercase">
                        Keyword ({MATCH_LABELS[rule.matchType]})
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {rule.matchType === "ANY_COMMENT" ? (
                          <span className="font-semibold text-black">All comments</span>
                        ) : (
                          rule.keywords.slice(0, 4).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-full border border-black/15 bg-[#e9ccff]/55 px-2 py-0.5 text-[11px] font-bold text-black"
                            >
                              {kw}
                            </span>
                          ))
                        )}
                        {rule.keywords.length > 4 && (
                          <span className="text-[11px] font-bold text-black/55">
                            +{rule.keywords.length - 4}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rule Activity */}
                    <div className="rounded-xl bg-[#f8fbff] px-3 py-2.5">
                      <p className="text-[10px] font-bold tracking-wide text-black/45 uppercase">
                        Rule Activity
                      </p>
                      <p className="mt-1 font-semibold text-black/80">
                        {(ruleStats[rule.id]?.total ?? 0) > 0
                          ? `${ruleStats[rule.id]?.sent ?? 0} ${
                              (ruleStats[rule.id]?.sent ?? 0) === 1 ? "DM" : "DMs"
                            } sent · ${ruleStats[rule.id]?.total ?? 0} processed`
                          : "0 DMs sent"}
                        {rule.userCooldownMinutes
                          ? ` · ${rule.userCooldownMinutes}m cooldown`
                          : ""}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Controls: Status Switch + Edit + Delete */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-black/10 pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.isActive}
                    disabled={togglingId === rule.id}
                    onClick={() => handleToggle(rule)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-60 ${
                      rule.isActive
                        ? "border-black/15 bg-[#e7faef] text-[#065f46] hover:bg-[#d1f5e0]"
                        : "border-black/15 bg-white text-black/70 hover:bg-black/5"
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                        rule.isActive ? "bg-[#0e8a4e]" : "bg-black/25"
                      }`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full bg-white transition-transform ${
                          rule.isActive ? "translate-x-3" : "translate-x-0"
                        }`}
                      />
                    </span>
                    {togglingId === rule.id
                      ? "Saving..."
                      : rule.isActive
                        ? "Enabled"
                        : "Disabled"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDuplicateModal(rule)}
                      aria-label={`Duplicate ${rule.name}`}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 text-xs font-bold text-black transition-colors hover:bg-[#dceeff]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Duplicate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(rule)}
                      aria-label={`Edit ${rule.name}`}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 text-xs font-bold text-black transition-colors hover:bg-[#dceeff]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setRuleToDelete(rule)}
                      aria-label={`Delete ${rule.name}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#fca5a5] bg-white text-[#dc2626] transition-colors hover:bg-[#fef2f2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={ruleToDelete !== null}
        title="Delete Automation Rule"
        description={
          ruleToDelete
            ? `Permanently delete "${ruleToDelete.name}"? Matching comments will stop receiving automated replies from this rule.`
            : ""
        }
        confirmLabel="Delete Rule"
        isLoading={isDeleting}
        onCancel={() => setRuleToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <RuleSimulatorModal
        open={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
      />
    </div>
  );
}
