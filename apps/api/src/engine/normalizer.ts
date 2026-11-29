import type {
  NormalizedCommentEvent,
  RawMetaCommentValue,
  RawMetaWebhookEntry,
} from "./types.js";

/**
 * Normalizes text for comparison:
 * - Unicode NFC normalization
 * - Collapses repeated whitespace/newlines into a single space
 * - Trims leading and trailing whitespace
 * - Converts to lowercase
 */
export function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export interface DirectCommentInput {
  commentId: string;
  mediaId: string;
  instagramAccountId: string;
  commenterId: string;
  commenterUsername?: string;
  text: string;
  parentCommentId?: string;
  timestamp?: Date | number | string;
}

/**
 * Parses and normalizes incoming comment data from either:
 * 1. Meta Webhook Entry format (entry[0] with id and changes)
 * 2. Meta Webhook Change Value format (value object + instagramAccountId)
 * 3. Direct normalized-style input object
 */
export function normalizeComment(
  input: unknown,
  fallbackAccountId?: string,
  extra?: {
    isLiveComment?: boolean;
    eventType?: "comments" | "live_comments";
    accountOwnerInstagramId?: string;
  }
): NormalizedCommentEvent {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid comment payload: input must be a non-null object");
  }

  const record = input as Record<string, unknown>;

  // Check if it's a Meta Webhook Entry: { id: "ig_account_id", changes: [...] }
  if (Array.isArray(record.changes) && record.changes.length > 0) {
    const entry = input as RawMetaWebhookEntry;
    const change =
      entry.changes.find(
        (c) => c.field === "comments" || c.field === "live_comments"
      ) ?? entry.changes[0];
    if (!change || !change.value) {
      throw new Error("Invalid Meta webhook entry: missing comment changes");
    }
    const isLive = change.field === "live_comments";
    return normalizeMetaCommentValue(
      change.value,
      entry.id || fallbackAccountId,
      { isLiveComment: isLive, eventType: isLive ? "live_comments" : "comments" }
    );
  }

  // Check if it's a direct Meta Webhook Entry with field and value: { id: "ig_account_id", field: "comments" | "live_comments", value: {...} }
  if (
    (record.field === "comments" || record.field === "live_comments") &&
    record.value &&
    typeof record.value === "object"
  ) {
    const isLive = record.field === "live_comments";
    return normalizeMetaCommentValue(
      record.value as RawMetaCommentValue,
      (record.id as string) || fallbackAccountId,
      { isLiveComment: isLive, eventType: isLive ? "live_comments" : "comments" }
    );
  }

  // Check if it's a direct Meta comment value: { id: "...", text: "...", from: { id: "..." }, media: { id: "..." } }
  if ("text" in record && ("from" in record || "media" in record)) {
    return normalizeMetaCommentValue(
      record as unknown as RawMetaCommentValue,
      fallbackAccountId,
      extra
    );
  }

  // Check if it's a DirectCommentInput: { commentId, mediaId, instagramAccountId, commenterId, text }
  const direct = record as unknown as Partial<DirectCommentInput>;
  if (direct.commentId && direct.mediaId && direct.text !== undefined) {
    const instagramAccountId = direct.instagramAccountId || fallbackAccountId;
    if (!instagramAccountId) {
      throw new Error("Missing required field: instagramAccountId");
    }
    if (!direct.commenterId) {
      throw new Error("Missing required field: commenterId");
    }

    const timestamp = direct.timestamp
      ? new Date(direct.timestamp)
      : new Date();

    return {
      commentId: String(direct.commentId).trim(),
      mediaId: String(direct.mediaId).trim(),
      instagramAccountId: String(instagramAccountId).trim(),
      commenterId: String(direct.commenterId).trim(),
      commenterUsername: direct.commenterUsername?.trim(),
      text: String(direct.text),
      normalizedText: normalizeText(String(direct.text)),
      timestamp,
      parentCommentId: direct.parentCommentId?.trim(),
      isReply: Boolean(direct.parentCommentId),
    };
  }

  throw new Error(
    "Unrecognized comment payload structure. Required fields: commentId/id, mediaId/media.id, text, commenterId/from.id"
  );
}

function normalizeMetaCommentValue(
  value: RawMetaCommentValue,
  instagramAccountId?: string,
  extra?: {
    isLiveComment?: boolean;
    eventType?: "comments" | "live_comments";
    accountOwnerInstagramId?: string;
  }
): NormalizedCommentEvent {
  if (!value.id) {
    throw new Error("Invalid Meta comment: missing 'id'");
  }
  if (value.text === undefined || value.text === null) {
    throw new Error("Invalid Meta comment: missing 'text'");
  }
  if (!value.media?.id) {
    throw new Error("Invalid Meta comment: missing 'media.id'");
  }
  if (!value.from?.id) {
    throw new Error("Invalid Meta comment: missing 'from.id'");
  }
  if (!instagramAccountId) {
    throw new Error("Missing instagramAccountId for Meta comment");
  }

  const timestamp = value.created_time
    ? typeof value.created_time === "number"
      ? new Date(value.created_time * 1000)
      : new Date(value.created_time)
    : new Date();

  const isReply = Boolean(value.parent_id && value.parent_id !== value.media.id);

  return {
    commentId: String(value.id).trim(),
    mediaId: String(value.media.id).trim(),
    instagramAccountId: String(instagramAccountId).trim(),
    accountOwnerInstagramId: extra?.accountOwnerInstagramId?.trim(),
    commenterId: String(value.from.id).trim(),
    commenterUsername: value.from.username?.trim(),
    text: String(value.text),
    normalizedText: normalizeText(String(value.text)),
    timestamp,
    parentCommentId: isReply ? String(value.parent_id).trim() : undefined,
    isReply,
    isLiveComment: extra?.isLiveComment ?? false,
    eventType: extra?.eventType ?? (extra?.isLiveComment ? "live_comments" : "comments"),
  };
}
