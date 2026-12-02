"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  RefreshCw,
  Workflow,
  X,
} from "lucide-react";
import {
  ApiError,
  useApiClient,
  type CreateAutomationInput,
  type InstagramMediaItem,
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

interface StarterTemplate {
  id: string;
  label: string;
  ruleName: string;
  matchType: KeywordMatchType;
  keywords: string;
  dm: string;
  ctaLabel: string;
  ctaUrl: string;
  publicReply: string;
  cooldown: string;
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "reel-link",
    label: "Reel Link Delivery",
    ruleName: "Reel Link Auto-DM",
    matchType: "CONTAINS_WORD",
    keywords: "link, send, url",
    dm: "Hey {{username}}! Thanks for commenting — tap below to open the link.",
    ctaLabel: "Open Link",
    ctaUrl: "https://your-link.com",
    publicReply: "Sent to your DMs!",
    cooldown: "60",
  },
  {
    id: "free-guide",
    label: "Free PDF / Guide",
    ruleName: "Free Guide Download",
    matchType: "CONTAINS_WORD",
    keywords: "guide, pdf, free",
    dm: "Hey {{username}}! Your free guide is ready — tap below to download it.",
    ctaLabel: "Grab the Guide",
    ctaUrl: "https://your-link.com/guide",
    publicReply: "Check your DM requests!",
    cooldown: "60",
  },
  {
    id: "promo-code",
    label: "Promo Code Drop",
    ruleName: "Discount Code DM",
    matchType: "CONTAINS_WORD",
    keywords: "code, discount, offer",
    dm: "Hey {{username}}! Use code SAVE20 at checkout for 20% off.",
    ctaLabel: "Shop the Offer",
    ctaUrl: "https://your-store.com",
    publicReply: "Just sent your code!",
    cooldown: "120",
  },
  {
    id: "waitlist",
    label: "Waitlist / Access",
    ruleName: "Waitlist Early Access",
    matchType: "CONTAINS_WORD",
    keywords: "waitlist, join, early",
    dm: "Hey {{username}}! Thanks for joining early — claim your invite below.",
    ctaLabel: "Join Waitlist",
    ctaUrl: "https://your-link.com/waitlist",
    publicReply: "Invite sent via DM!",
    cooldown: "",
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
    duplicateDraft,
    closeModal,
    saveAutomation,
    connectInstagram,
    isConnectingInstagram,
  } = useDashboardData();
  const { getAccountMedia } = useApiClient();

  const [instagramAccountId, setInstagramAccountId] = useState("");
  const [name, setName] = useState("");
  const [targetType, setTargetType] = useState<PostTargetType>("ALL_POSTS");
  const [postIdsText, setPostIdsText] = useState("");
  const [matchType, setMatchType] = useState<KeywordMatchType>("CONTAINS_WORD");
  const [keywordsText, setKeywordsText] = useState("");
  const [excludeText, setExcludeText] = useState("");
  const [dmMessageTemplate, setDmMessageTemplate] = useState("");
  const [dmCtaLabel, setDmCtaLabel] = useState("");
  const [dmCtaUrl, setDmCtaUrl] = useState("");
  const [publicReplyTemplate, setPublicReplyTemplate] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [priority, setPriority] = useState(0);
  const [cooldownMinutes, setCooldownMinutes] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [mediaItems, setMediaItems] = useState<InstagramMediaItem[]>([]);
  const [mediaNextCursor, setMediaNextCursor] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isLoadingMoreMedia, setIsLoadingMoreMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [showManualIds, setShowManualIds] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedPostIds = useMemo(() => parseCommaTags(postIdsText), [postIdsText]);

  useEffect(() => {
    if (!modalOpen) return;
    setFormError(null);
    setMediaError(null);
    setShowManualIds(false);
    const sourceRule = editingRule ?? duplicateDraft;
    if (sourceRule) {
      setInstagramAccountId(sourceRule.instagramAccountId);
      setName(editingRule ? sourceRule.name : `${sourceRule.name} (Copy)`);
      setTargetType(sourceRule.targetType);
      setPostIdsText(sourceRule.targetPostIds.join(", "));
      setMatchType(sourceRule.matchType);
      setKeywordsText(sourceRule.keywords.join(", "));
      setExcludeText(sourceRule.excludeKeywords.join(", "));
      setDmMessageTemplate(sourceRule.dmMessageTemplate);
      setDmCtaLabel(sourceRule.dmCtaLabel || "");
      setDmCtaUrl(sourceRule.dmCtaUrl || "");
      setPublicReplyTemplate(sourceRule.publicReplyTemplate || "");
      setCaseSensitive(sourceRule.caseSensitive);
      setPriority(sourceRule.priority);
      setCooldownMinutes(
        sourceRule.userCooldownMinutes ? String(sourceRule.userCooldownMinutes) : "",
      );
      setIsActive(editingRule ? sourceRule.isActive : true);
    } else {
      setInstagramAccountId(accounts[0]?.id || "");
      setName("");
      setTargetType("ALL_POSTS");
      setPostIdsText("");
      setMatchType("CONTAINS_WORD");
      setKeywordsText("");
      setExcludeText("");
      setDmMessageTemplate("");
      setDmCtaLabel("");
      setDmCtaUrl("");
      setPublicReplyTemplate("");
      setCaseSensitive(false);
      setPriority(0);
      setCooldownMinutes("");
      setIsActive(true);
    }
  }, [accounts, duplicateDraft, editingRule, modalOpen]);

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

  useEffect(() => {
    if (!modalOpen || targetType !== "SPECIFIC_POSTS" || !instagramAccountId) {
      return;
    }

    let cancelled = false;
    setIsLoadingMedia(true);
    setMediaError(null);

    getAccountMedia(instagramAccountId, { limit: 12 })
      .then((res) => {
        if (cancelled) return;
        setMediaItems(res.data || []);
        setMediaNextCursor(res.nextCursor ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : "Could not load Instagram posts for this account.";
        setMediaError(msg);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });

    return () => {
      cancelled = true;
    };
  }, [getAccountMedia, instagramAccountId, modalOpen, targetType]);

  const reloadMedia = useCallback(
    async (cursor?: string) => {
      if (!instagramAccountId) return;
      try {
        if (cursor) {
          setIsLoadingMoreMedia(true);
        } else {
          setIsLoadingMedia(true);
        }
        setMediaError(null);
        const res = await getAccountMedia(instagramAccountId, {
          limit: 12,
          after: cursor,
        });
        setMediaItems((prev) => {
          if (!cursor) return res.data || [];
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...(res.data || []).filter((m) => !seen.has(m.id))];
        });
        setMediaNextCursor(res.nextCursor ?? null);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : "Could not load Instagram posts for this account.";
        setMediaError(msg);
      } finally {
        setIsLoadingMedia(false);
        setIsLoadingMoreMedia(false);
      }
    },
    [getAccountMedia, instagramAccountId],
  );

  const toggleMediaSelection = useCallback(
    (mediaId: string) => {
      const current = parseCommaTags(postIdsText);
      const next = current.includes(mediaId)
        ? current.filter((id) => id !== mediaId)
        : [...current, mediaId];
      setPostIdsText(next.join(", "));
    },
    [postIdsText],
  );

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

    const trimmedCtaLabel = dmCtaLabel.trim();
    const trimmedCtaUrl = dmCtaUrl.trim();
    if (Boolean(trimmedCtaLabel) !== Boolean(trimmedCtaUrl)) {
      setFormError("Provide both CTA Button Label and Destination URL, or leave both blank.");
      return;
    }
    if (trimmedCtaLabel.length > 20) {
      setFormError("CTA Button Label must be 20 characters or fewer (Meta limit).");
      return;
    }
    if (trimmedCtaUrl) {
      try {
        const parsed = new URL(trimmedCtaUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setFormError("CTA Destination URL must start with http:// or https://.");
          return;
        }
      } catch {
        // setFormError("Enter a valid CTA Destination URL (e.g. https://example.com).");
        return;
      }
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
      dmCtaLabel: trimmedCtaLabel || null,
      dmCtaUrl: trimmedCtaUrl || null,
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/15 bg-[#dceeff] text-[#175fd9]">
              <Workflow className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="automation-modal-title" className="text-lg font-bold text-black">
                {editingRule
                  ? "Edit Automation Rule"
                  : duplicateDraft
                    ? "Duplicate Automation Rule"
                    : "Create Automation Rule"}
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

          {!editingRule && !duplicateDraft && (
            <div className="rounded-2xl border border-black/10 bg-[#f8fbff] p-3.5">
              <p className="text-[11px] font-bold tracking-wide text-black/60 uppercase">
                One-Click Starter Templates
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setName(tpl.ruleName);
                      setMatchType(tpl.matchType);
                      setKeywordsText(tpl.keywords);
                      setDmMessageTemplate(tpl.dm);
                      setDmCtaLabel(tpl.ctaLabel);
                      setDmCtaUrl(tpl.ctaUrl);
                      setPublicReplyTemplate(tpl.publicReply);
                      setCooldownMinutes(tpl.cooldown);
                    }}
                    className="cursor-pointer rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-bold text-black transition-colors hover:border-black hover:bg-[#dceeff]"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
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
                onChange={(e) => {
                  const nextId = e.target.value;
                  setInstagramAccountId(nextId);
                  setMediaItems([]);
                  setMediaNextCursor(null);
                  if (!editingRule) {
                    setPostIdsText("");
                  }
                }}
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
                    label: "Specific Posts & Reels",
                    desc: "Click thumbnails to target",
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
              <div className="mt-3 space-y-3 rounded-2xl border border-black/10 bg-[#f8fbff] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-black">
                      Select Posts or Reels
                    </span>
                    <span className="rounded-full bg-[#dceeff] px-2.5 py-0.5 text-[11px] font-bold text-[#175fd9]">
                      {selectedPostIds.length} selected
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowManualIds((v) => !v)}
                      className="cursor-pointer text-[11px] font-bold text-black/60 hover:text-black"
                    >
                      {showManualIds ? "Hide ID input" : "Enter ID manually"}
                    </button>
                    <button
                      type="button"
                      onClick={() => reloadMedia()}
                      disabled={isLoadingMedia || !instagramAccountId}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/15 bg-white px-2.5 py-1 text-[11px] font-bold text-black hover:bg-[#dceeff] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isLoadingMedia ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      Refresh
                    </button>
                  </div>
                </div>

                {isLoadingMedia ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="aspect-[4/5] animate-pulse rounded-xl border border-black/10 bg-black/5"
                      />
                    ))}
                  </div>
                ) : mediaError ? (
                  <div className="rounded-xl border border-[#fb4903]/30 bg-[#fff3ef] p-3.5 text-xs text-[#9a2b00]">
                    <p className="font-bold">{mediaError}</p>
                    <p className="mt-1 text-black/65">
                      You can retry loading posts or paste Media IDs manually below.
                    </p>
                  </div>
                ) : mediaItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-black/15 bg-white p-5 text-center text-xs text-black/60">
                    No published posts or reels were returned for this Instagram account.
                  </div>
                ) : (
                  <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {mediaItems.map((item) => {
                        const isSelected = selectedPostIds.includes(item.id);
                        const isReel =
                          item.mediaProductType === "REELS" || item.mediaType === "VIDEO";
                        const isCarousel = item.mediaType === "CAROUSEL_ALBUM";

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleMediaSelection(item.id)}
                            aria-pressed={isSelected}
                            className={`group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-xl border text-left transition-all ${
                              isSelected
                                ? "border-[#175fd9] ring-2 ring-[#4da2ff]"
                                : "border-black/15 bg-white hover:border-black/40"
                            }`}
                          >
                            {item.thumbnailUrl ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.caption || "Instagram post thumbnail"}
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#dceeff] to-[#e9ccff] p-3 text-center text-black/65">
                                {isReel ? (
                                  <Film className="h-6 w-6" aria-hidden="true" />
                                ) : (
                                  <ImageIcon className="h-6 w-6" aria-hidden="true" />
                                )}
                                <span className="mt-1 text-[10px] font-bold uppercase">
                                  No preview
                                </span>
                              </div>
                            )}

                            {/* Top Badges: Type + Checkmark */}
                            <div className="absolute inset-x-2 top-2 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                                {isReel ? (
                                  <Film className="h-2.5 w-2.5" aria-hidden="true" />
                                ) : isCarousel ? (
                                  <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                                ) : (
                                  <ImageIcon className="h-2.5 w-2.5" aria-hidden="true" />
                                )}
                                {isReel ? "Reel" : isCarousel ? "Carousel" : "Post"}
                              </span>

                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                                  isSelected
                                    ? "border-[#175fd9] bg-[#175fd9] text-white"
                                    : "border-white/80 bg-black/35 text-transparent"
                                }`}
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </div>

                            {/* Bottom Caption Overlay */}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 pt-6 pb-2 text-white">
                              <p className="truncate text-[11px] font-semibold">
                                {item.caption || "Untitled post"}
                              </p>
                              <p className="text-[10px] text-white/75">
                                {item.timestamp
                                  ? new Date(item.timestamp).toLocaleDateString()
                                  : `#${item.id.slice(-6)}`}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {mediaNextCursor && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => reloadMedia(mediaNextCursor)}
                          disabled={isLoadingMoreMedia}
                          className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-bold text-black hover:bg-[#dceeff] disabled:opacity-50"
                        >
                          {isLoadingMoreMedia ? "Loading..." : "Load more posts"}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {(showManualIds || Boolean(mediaError)) && (
                  <input
                    type="text"
                    value={postIdsText}
                    onChange={(e) => setPostIdsText(e.target.value)}
                    placeholder="Or paste Instagram Media IDs separated by commas (e.g. 1804921048291)"
                    className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-xs text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                  />
                )}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wide text-black/70 uppercase">
                  Private DM Message
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDmMessageTemplate((prev) => {
                        const needsSpace = prev.length > 0 && !/\s$/.test(prev);
                        return `${prev}${needsSpace ? " " : ""}{{username}}`;
                      })
                    }
                    className="cursor-pointer rounded-full border border-black/15 bg-[#dceeff] px-2.5 py-0.5 text-[11px] font-bold text-[#175fd9] transition-colors hover:bg-[#c5e2ff]"
                  >
                    + {"{{username}}"}
                  </button>
                  <span className="text-[11px] font-medium text-black/45">
                    {dmMessageTemplate.length}/1000
                  </span>
                </div>
              </div>
              <textarea
                rows={3}
                maxLength={1000}
                value={dmMessageTemplate}
                onChange={(e) => setDmMessageTemplate(e.target.value)}
                placeholder="Hey {{username}}! Thanks for commenting — here is the link you asked for:"
                className="mt-1.5 w-full resize-y rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] text-black/50">
                Use <code className="rounded bg-black/5 px-1 py-0.5 font-mono">{"{{username}}"}</code> to personalize with the commenter&apos;s @handle.
              </span>
            </label>

            {/* Rich CTA DM Button (Optional) */}
            <div className="rounded-2xl border border-black/10 bg-[#f8fbff] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="h-3.5 w-3.5 text-[#175fd9]" aria-hidden="true" />
                  <span className="text-xs font-bold tracking-wide text-black/75 uppercase">
                    Clickable DM Button (Optional)
                  </span>
                </div>
                {(dmCtaLabel || dmCtaUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDmCtaLabel("");
                      setDmCtaUrl("");
                    }}
                    className="cursor-pointer text-[11px] font-bold text-black/55 hover:text-black"
                  >
                    Clear button
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-black/65">
                      Button Label
                    </span>
                    <span className="text-[11px] font-medium text-black/45">
                      {dmCtaLabel.length}/20
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={20}
                    value={dmCtaLabel}
                    onChange={(e) => setDmCtaLabel(e.target.value)}
                    placeholder="e.g. Grab the Guide"
                    className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold text-black/65">
                    Destination URL
                  </span>
                  <input
                    type="url"
                    maxLength={500}
                    value={dmCtaUrl}
                    onChange={(e) => setDmCtaUrl(e.target.value)}
                    placeholder="https://your-site.com/guide"
                    className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm text-black placeholder:text-black/35 focus:border-[#4da2ff] focus:outline-none"
                  />
                </label>
              </div>

              {dmCtaLabel.trim() && dmCtaUrl.trim() ? (
                <div className="rounded-2xl border border-black/10 bg-white p-3.5">
                  <p className="text-[10px] font-bold tracking-wide text-black/45 uppercase">
                    Instagram DM Card Preview
                  </p>
                  <div className="mt-2 max-w-[300px] overflow-hidden rounded-2xl border border-black/15 bg-[#f9fbff]">
                    <div className="px-3.5 py-2.5 text-xs font-semibold text-black/85">
                      {dmMessageTemplate.trim() || "Your personalized DM message appears here"}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 border-t border-black/10 bg-[#dceeff] px-3 py-2 text-xs font-extrabold text-[#175fd9]">
                      <span>{dmCtaLabel.trim()}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-black/50">
                  Sends a tappable Instagram link card instead of a raw pasted URL (automatically falls back to plain text if unsupported).
                </p>
              )}
            </div>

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
