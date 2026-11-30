"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import {
  ApiError,
  type CreateAutomationInput,
  type KeywordMatchType,
  type PostTargetType,
} from "../../lib/api";
import { useDashboardData } from "./DashboardDataContext";

const MATCH_TYPE_OPTIONS: { value: KeywordMatchType; label: string; hint: string }[] = [
  {
    value: "CONTAINS_WORD",
    label: "Contains whole word",
    hint: 'Triggers when a word matches cleanly (e.g. "link")',
  },
  {
    value: "EXACT",
    label: "Exact comment match",
    hint: "Triggers only when the entire comment matches",
  },
  {
    value: "CONTAINS_SUBSTRING",
    label: "Contains substring",
    hint: "Triggers when text contains the keyword anywhere",
  },
  {
    value: "ANY_COMMENT",
    label: "Any comment",
    hint: "Replies to every qualifying comment on targeted posts",
  },
];

function parseCommaTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function AutomationModal() {
  const {
    accounts,
    modalOpen,
    editingRule,
    closeModal,
    saveAutomation,
    connectInstagram,
    isConnectingInstagram,
  } = useDashboardData();

  const [instagramAccountId, setInstagramAccountId] = useState("");
  const [name, setName] = useState("");
  const [targetType, setTargetType] = useState<PostTargetType>("ALL_POSTS");
  const [postIdsText, setPostIdsText] = useState("");
  const [matchType, setMatchType] = useState<KeywordMatchType>("CONTAINS_WORD");
  const [keywordsText, setKeywordsText] = useState("");
  const [excludeText, setExcludeText] = useState("");
  const [dmMessageTemplate, setDmMessageTemplate] = useState("");
  const [publicReplyTemplate, setPublicReplyTemplate] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [priority, setPriority] = useState(0);
  const [cooldownMinutes, setCooldownMinutes] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    setFormError(null);
    if (editingRule) {
      setInstagramAccountId(editingRule.instagramAccountId);
      setName(editingRule.name);
      setTargetType(editingRule.targetType);
      setPostIdsText(editingRule.targetPostIds.join(", "));
      setMatchType(editingRule.matchType);
      setKeywordsText(editingRule.keywords.join(", "));
      setExcludeText(editingRule.excludeKeywords.join(", "));
      setDmMessageTemplate(editingRule.dmMessageTemplate);
      setPublicReplyTemplate(editingRule.publicReplyTemplate || "");
      setCaseSensitive(editingRule.caseSensitive);
      setPriority(editingRule.priority);
      setCooldownMinutes(
        editingRule.userCooldownMinutes ? String(editingRule.userCooldownMinutes) : "",
      );
      setIsActive(editingRule.isActive);
    } else {
      setInstagramAccountId(accounts[0]?.id || "");
      setName("");
      setTargetType("ALL_POSTS");
      setPostIdsText("");
      setMatchType("CONTAINS_WORD");
      setKeywordsText("");
      setExcludeText("");
      setDmMessageTemplate("");
      setPublicReplyTemplate("");
      setCaseSensitive(false);
      setPriority(0);
      setCooldownMinutes("");
      setIsActive(true);
    }
  }, [accounts, editingRule, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeModal, isSubmitting, modalOpen]);

  if (!modalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!instagramAccountId) {
      setFormError("Please select or connect an Instagram account first.");
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Automation name is required.");
      return;
    }

    const parsedKeywords = parseCommaTags(keywordsText);
    if (matchType !== "ANY_COMMENT" && parsedKeywords.length === 0) {
      setFormError("Add at least one trigger keyword unless Match Mode is Any Comment.");
      return;
    }

    const parsedPostIds = parseCommaTags(postIdsText);
    if (targetType === "SPECIFIC_POSTS" && parsedPostIds.length === 0) {
      setFormError("Enter at least one Instagram media/post ID for Specific Posts targeting.");
      return;
    }

    const trimmedDm = dmMessageTemplate.trim();
    if (!trimmedDm) {
      setFormError("DM message template is required.");
      return;
    }

    let parsedCooldown: number | null = null;
    if (cooldownMinutes.trim()) {
      const n = Number(cooldownMinutes.trim());
      if (!Number.isInteger(n) || n < 1 || n > 43200) {
        setFormError("Cooldown must be a whole number between 1 and 43,200 minutes.");
        return;
      }
      parsedCooldown = n;
    }

    const payload: CreateAutomationInput = {
      instagramAccountId,
      name: trimmedName,
      targetType,
      targetPostIds: targetType === "SPECIFIC_POSTS" ? parsedPostIds : [],
      matchType,
      keywords: matchType === "ANY_COMMENT" ? [] : parsedKeywords,
      excludeKeywords: parseCommaTags(excludeText),
      caseSensitive,
      priority: Number.isFinite(priority) ? Math.min(100, Math.max(0, Math.round(priority))) : 0,
      userCooldownMinutes: parsedCooldown,
      dmMessageTemplate: trimmedDm,
      publicReplyTemplate: publicReplyTemplate.trim() ? publicReplyTemplate.trim() : null,
      isActive,
    };

    try {
      setIsSubmitting(true);
      await saveAutomation(payload, editingRule?.id);
      closeModal();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Unable to save automation rule.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="automation-modal-title"
      onClick={() => {
        if (!isSubmitting) closeModal();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-[26px] border border-black/15 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/10 bg-[#f6faff] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/15 bg-[#dceeff] text-black">
              <Sparkles className="h-4 w-4 text-[#175fd9]" aria-hidden="true" />
            </span>
            <div>
              <h2 id="automation-modal-title" className="text-lg font-bold text-black">
                {editingRule ? "Edit Automation Rule" : "Create Automation Rule"}
              </h2>
              <p className="text-xs text-black/60">
                Configure comment matching, post scope, and instant DM delivery
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="cursor-pointer rounded-full p-2 text-black/55 transition-colors hover:bg-black/5 hover:text-black disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {accounts.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4da2ff]/50 bg-[#edf5ff] p-4">
              <div className="text-xs sm:text-sm text-black/80">
                <p className="font-bold text-black">Instagram account required</p>
                <p>Connect an Instagram Professional account before creating rules.</p>
              </div>
              <button
                type="button"
                onClick={connectInstagram}
                disabled={isConnectingInstagram}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {isConnectingInstagram ? "Redirecting..." : "Connect Instagram"}
              </button>
            </div>
          )}

          {formError && (
            <div className="rounded-2xl border border-[#fb4903]/40 bg-[#fff3ef] px-4 py-3 text-sm font-medium text-[#b83200]">
              {formError}
            </div>
          )}

          {/* Account & Name */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Instagram Account
              </span>
              <select
                value={instagramAccountId}
                onChange={(e) => setInstagramAccountId(e.target.value)}
                disabled={accounts.length === 0}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black focus:border-[#4da2ff] focus:outline-none disabled:bg-black/5"
              >
                {accounts.length === 0 ? (
                  <option value="">No accounts connected</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      @{acc.username}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Automation Name
              </span>
              <input
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pricing Link Auto-DM"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>
          </div>

          {/* Post Targeting */}
          <div>
            <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
              Selected Post Scope
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "ALL_POSTS", label: "All Posts & Reels", desc: "Global profile rule" },
                  {
                    id: "SPECIFIC_POSTS",
                    label: "Specific Post IDs",
                    desc: "Pin to specific media IDs",
                  },
                ] as const
              ).map((option) => {
                const selected = targetType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setTargetType(option.id)}
                    className={`cursor-pointer rounded-2xl border px-4 py-3 text-left transition-colors ${
                      selected
                        ? "border-black bg-[#dceeff] text-black"
                        : "border-black/15 bg-white text-black/75 hover:bg-black/[0.02]"
                    }`}
                  >
                    <p className="text-sm font-bold">{option.label}</p>
                    <p className="text-xs text-black/60">{option.desc}</p>
                  </button>
                );
              })}
            </div>

            {targetType === "SPECIFIC_POSTS" && (
              <div className="mt-3">
                <input
                  type="text"
                  value={postIdsText}
                  onChange={(e) => setPostIdsText(e.target.value)}
                  placeholder="Enter Instagram Media IDs separated by commas (e.g. 1804921048291)"
                  className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Keyword Matching */}
          <div className="rounded-2xl border border-black/10 bg-[#f8fbff] p-4 space-y-3.5">
            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Keyword Match Mode
              </span>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as KeywordMatchType)}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black focus:border-[#4da2ff] focus:outline-none"
              >
                {MATCH_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-black/55">
                {MATCH_TYPE_OPTIONS.find((m) => m.value === matchType)?.hint}
              </span>
            </label>

            {matchType !== "ANY_COMMENT" && (
              <label className="block">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Trigger Keywords (comma-separated)
                </span>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="e.g. link, price, guide"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                />
              </label>
            )}

            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Exclude Keywords (optional)
              </span>
              <input
                type="text"
                value={excludeText}
                onChange={(e) => setExcludeText(e.target.value)}
                placeholder="e.g. spam, refund"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>
          </div>

          {/* DM & Public Reply Templates */}
          <div className="space-y-4">
            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Private DM Message
                </span>
                <span className="text-[11px] font-medium text-black/45">
                  {dmMessageTemplate.length}/1000
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={1000}
                value={dmMessageTemplate}
                onChange={(e) => setDmMessageTemplate(e.target.value)}
                placeholder="Hey! Thanks for commenting — here is the link you asked for:"
                className="mt-1.5 w-full resize-y rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Public Comment Reply (optional)
                </span>
                <span className="text-[11px] font-medium text-black/45">
                  {publicReplyTemplate.length}/500
                </span>
              </div>
              <input
                type="text"
                maxLength={500}
                value={publicReplyTemplate}
                onChange={(e) => setPublicReplyTemplate(e.target.value)}
                placeholder="e.g. Sent! Check your DM requests ✨"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>
          </div>

          {/* Rule Settings Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Priority (0–100)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black focus:border-[#4da2ff] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                Cooldown (mins)
              </span>
              <input
                type="number"
                min={1}
                max={43200}
                value={cooldownMinutes}
                onChange={(e) => setCooldownMinutes(e.target.value)}
                placeholder="None"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>

            <div className="flex flex-col justify-end gap-2 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-black/80">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                  className="h-4 w-4 rounded accent-black"
                />
                Case sensitive
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-black/80">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#175fd9]"
                />
                Activate immediately
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-black/10 pt-4">
            <button
              type="button"
              onClick={closeModal}
              disabled={isSubmitting}
              className="cursor-pointer rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-black/5 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || accounts.length === 0}
              className="cursor-pointer rounded-full bg-black px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Saving..."
                : editingRule
                  ? "Save Changes"
                  : "Create Automation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
