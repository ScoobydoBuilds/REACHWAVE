"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, ExternalLink, FlaskConical, Send, SkipForward, X } from "lucide-react";
import {
  ApiError,
  useApiClient,
  type SimulateAutomationResult,
} from "../../lib/api";
import { useDashboardData } from "./DashboardDataContext";

interface RuleSimulatorModalProps {
  open: boolean;
  onClose: () => void;
}

const EVAL_STATUS_LABEL: Record<string, { label: string; badgeClass: string }> = {
  MATCHED: { label: "Matched", badgeClass: "bg-[#e7faef] text-[#065f46]" },
  NO_MATCH: { label: "Keyword Miss", badgeClass: "bg-black/10 text-black/65" },
  EXCLUDED_KEYWORD: { label: "Excluded Word", badgeClass: "bg-[#fff8dc] text-[#9a6b00]" },
  TARGET_MISMATCH: { label: "Post Mismatch", badgeClass: "bg-[#f3eaff] text-[#6d28d9]" },
  ACCOUNT_MISMATCH: { label: "Wrong Account", badgeClass: "bg-black/10 text-black/65" },
  INACTIVE_RULE: { label: "Paused", badgeClass: "bg-black/10 text-black/55" },
};

const QUICK_SAMPLE_COMMENTS = ["link", "Send guide please", "spam link"];

export function RuleSimulatorModal({ open, onClose }: RuleSimulatorModalProps) {
  const { accounts, automations } = useDashboardData();
  const { simulateAutomation } = useApiClient();

  const [accountId, setAccountId] = useState("");
  const [commentText, setCommentText] = useState("Send link please");
  const [commenterUsername, setCommenterUsername] = useState("rahul_dev");
  const [mediaId, setMediaId] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimulateAutomationResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setResult(null);
    if (!accountId && accounts[0]) {
      setAccountId(accounts[0].id);
    }
  }, [accountId, accounts, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRunning) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isRunning, onClose, open]);

  if (!open) return null;

  const accountSpecificPosts = Array.from(
    new Set(
      automations
        .filter(
          (r) =>
            r.instagramAccountId === accountId &&
            r.targetType === "SPECIFIC_POSTS",
        )
        .flatMap((r) => r.targetPostIds),
    ),
  );

  const handleRun = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!accountId) {
      setError("Select an Instagram account to simulate.");
      return;
    }
    if (!commentText.trim()) {
      setError("Enter a sample comment to test.");
      return;
    }

    try {
      setIsRunning(true);
      const sim = await simulateAutomation({
        instagramAccountId: accountId,
        commentText: commentText.trim(),
        commenterUsername: commenterUsername.trim() || undefined,
        mediaId: mediaId.trim() || undefined,
      });
      setResult(sim);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to run rule simulation.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulator-modal-title"
      onClick={() => {
        if (!isRunning) onClose();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[26px] border border-black/15 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/10 bg-[#f6faff] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/15 bg-[#dceeff] text-[#175fd9]">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="simulator-modal-title" className="text-lg font-bold text-black">
                Test Rule Simulator
              </h2>
              <p className="text-xs text-black/60">
                Dry-run keyword matching and DM rendering without sending real DMs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulator"
            className="cursor-pointer rounded-full p-2 text-black/55 hover:bg-black/5 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <form onSubmit={handleRun} className="space-y-4">
            {error && (
              <div className="rounded-2xl border border-[#fb4903]/40 bg-[#fff3ef] px-4 py-3 text-xs font-semibold text-[#b83200]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Instagram Account
                </span>
                <select
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    setMediaId("");
                    setResult(null);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black focus:border-[#4da2ff] focus:outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      @{acc.username}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Commenter Username (optional)
                </span>
                <input
                  type="text"
                  value={commenterUsername}
                  onChange={(e) => setCommenterUsername(e.target.value)}
                  placeholder="e.g. rahul_dev"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                />
              </label>
            </div>

            {accountSpecificPosts.length > 0 && (
              <label className="block">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Target Post ID (optional)
                </span>
                <select
                  value={mediaId}
                  onChange={(e) => setMediaId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black focus:border-[#4da2ff] focus:outline-none"
                >
                  <option value="">Any post (test All-Posts rules)</option>
                  {accountSpecificPosts.map((pid) => (
                    <option key={pid} value={pid}>
                      Specific Post #{pid}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Sample Comment Text
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SAMPLE_COMMENTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setCommentText(sample)}
                      className="cursor-pointer rounded-full border border-black/15 bg-[#f8fbff] px-2.5 py-0.5 text-[11px] font-bold text-black/75 hover:bg-[#dceeff]"
                    >
                      &ldquo;{sample}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Type a comment like: link please"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isRunning || accounts.length === 0}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-50"
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                {isRunning ? "Simulating..." : "Run Simulation"}
              </button>
            </div>
          </form>

          {result && (
            <div className="space-y-4 border-t border-black/10 pt-4">
              {result.executionStatus === "ELIGIBLE" && result.selectedRule ? (
                <div className="rounded-2xl border border-[#10b981]/40 bg-[#ecfdf5] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#065f46] uppercase">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Matched: {result.selectedRule.name}
                    </span>
                    {result.matchedKeyword && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#065f46]">
                        Keyword: {result.matchedKeyword}
                      </span>
                    )}
                  </div>

                  {result.selectedRule.renderedDm && (
                    <div className="mt-3 rounded-xl border border-black/10 bg-white p-3.5">
                      <p className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-black/50 uppercase">
                        <Send className="h-3 w-3 text-[#175fd9]" aria-hidden="true" />
                        DM Output Preview
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm font-medium text-black">
                        {result.selectedRule.renderedDm}
                      </p>
                      {result.selectedRule.ctaButton && (
                        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-black/15 bg-[#dceeff] px-3.5 py-2 text-xs font-extrabold text-[#175fd9]">
                          <span>{result.selectedRule.ctaButton.label}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          <span className="font-normal text-black/55">
                            ({result.selectedRule.ctaButton.url})
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {result.selectedRule.renderedPublicReply && (
                    <p className="mt-2 text-xs font-medium text-[#065f46]">
                      Public reply text: &ldquo;{result.selectedRule.renderedPublicReply}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-black/15 bg-[#fff9db] p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-black uppercase">
                    <SkipForward className="h-4 w-4 text-[#9a6b00]" aria-hidden="true" />
                    No DM Triggered ({result.skipReason || "NO_RULES_MATCHED"})
                  </span>
                  <p className="mt-1 text-xs text-black/65">
                    None of your active rules matched this comment and post scope.
                  </p>
                </div>
              )}

              <div>
                <p className="text-[11px] font-bold tracking-wide text-black/55 uppercase">
                  Rule Evaluation Breakdown ({result.evaluatedRules.length})
                </p>
                <div className="mt-2 space-y-2">
                  {result.evaluatedRules.map((ev) => {
                    const ui = EVAL_STATUS_LABEL[ev.status] ?? {
                      label: ev.status,
                      badgeClass: "bg-black/10 text-black/70",
                    };
                    return (
                      <div
                        key={ev.ruleId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#f8fbff] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-black">
                            {ev.name}
                            {ev.priority > 0 ? ` (Priority ${ev.priority})` : ""}
                          </p>
                          {ev.reason && (
                            <p className="truncate text-[11px] text-black/55">{ev.reason}</p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${ui.badgeClass}`}
                        >
                          {ui.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
