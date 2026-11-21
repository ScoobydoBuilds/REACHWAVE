import type { KeywordMatchType } from "./types.js";
import { normalizeText } from "./normalizer.js";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Checks if a specific keyword matches the comment text according to the match type.
 */
export function matchesKeyword(
  commentText: string,
  keyword: string,
  matchType: KeywordMatchType,
  caseSensitive: boolean = false
): boolean {
  if (matchType === "ANY_COMMENT") {
    // Matches any comment that is not completely empty
    return commentText !== undefined && commentText !== null;
  }

  const rawKeyword = keyword ? keyword.trim() : "";
  if (!rawKeyword) {
    return false;
  }

  if (matchType === "EXACT") {
    if (caseSensitive) {
      return commentText.trim() === rawKeyword;
    }
    return normalizeText(commentText) === normalizeText(rawKeyword);
  }

  const textToSearch = caseSensitive ? commentText : commentText.toLowerCase();
  const searchKeyword = caseSensitive ? rawKeyword : rawKeyword.toLowerCase();

  if (matchType === "CONTAINS_SUBSTRING") {
    return textToSearch.includes(searchKeyword);
  }

  if (matchType === "CONTAINS_WORD") {
    // Word boundary match using Unicode property escapes
    // Matches if keyword is bounded by start/end of string, whitespace, punctuation, or symbols
    const escaped = escapeRegex(searchKeyword);
    const flags = caseSensitive ? "u" : "iu";
    const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escaped}(?:$|[^\\p{L}\\p{N}_])`, flags);
    return pattern.test(commentText);
  }

  return false;
}

export interface ExclusionCheckResult {
  isExcluded: boolean;
  matchedExcludeKeyword?: string;
}

/**
 * Checks if the comment text contains any of the excluded keywords.
 * Excluded keywords use word-boundary matching (or substring if specified).
 */
export function isKeywordExcluded(
  commentText: string,
  excludeKeywords?: string[],
  caseSensitive: boolean = false
): ExclusionCheckResult {
  if (!excludeKeywords || excludeKeywords.length === 0) {
    return { isExcluded: false };
  }

  for (const rawExcluded of excludeKeywords) {
    const trimmed = rawExcluded ? rawExcluded.trim() : "";
    if (!trimmed) continue;

    // Use word-boundary matching for excluded keywords to avoid false positives
    // (e.g. excluding "bad" shouldn't exclude "badge")
    if (matchesKeyword(commentText, trimmed, "CONTAINS_WORD", caseSensitive)) {
      return {
        isExcluded: true,
        matchedExcludeKeyword: trimmed,
      };
    }
  }

  return { isExcluded: false };
}
