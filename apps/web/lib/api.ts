"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback } from "react";

export type PostTargetType = "ALL_POSTS" | "SPECIFIC_POSTS";
export type KeywordMatchType =
  | "EXACT"
  | "CONTAINS_WORD"
  | "CONTAINS_SUBSTRING"
  | "ANY_COMMENT";

export interface InstagramAccount {
  id: string;
  instagramId: string;
  appScopedId?: string | null;
  username: string;
  profilePictureUrl: string | null;
  isActive: boolean;
  tokenExpiresAt?: string | null;
  webhookSubscribed?: boolean;
  webhookSetupError?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    automationRules: number;
  };
}

export interface AutomationRule {
  id: string;
  userId: string;
  instagramAccountId: string;
  name: string;
  isActive: boolean;
  priority: number;
  targetType: PostTargetType;
  targetPostIds: string[];
  matchType: KeywordMatchType;
  keywords: string[];
  excludeKeywords: string[];
  caseSensitive: boolean;
  userCooldownMinutes: number | null;
  dmMessageTemplate: string;
  dmCtaLabel: string | null;
  dmCtaUrl: string | null;
  publicReplyTemplate: string | null;
  createdAt: string;
  updatedAt: string;
  instagramAccount?: {
    id: string;
    username: string;
    instagramId: string;
  };
}

export interface CreateAutomationInput {
  instagramAccountId: string;
  name: string;
  targetType: PostTargetType;
  targetPostIds: string[];
  matchType: KeywordMatchType;
  keywords: string[];
  excludeKeywords: string[];
  caseSensitive: boolean;
  priority: number;
  userCooldownMinutes?: number | null;
  dmMessageTemplate: string;
  dmCtaLabel?: string | null;
  dmCtaUrl?: string | null;
  publicReplyTemplate?: string | null;
  isActive: boolean;
}

export type UpdateAutomationInput = Partial<CreateAutomationInput>;

export interface ConnectResponse {
  success: boolean;
  authUrl: string;
  state: string;
  configId: string;
  redirectUri: string;
}

export interface AccountsResponse {
  success: boolean;
  count: number;
  data: InstagramAccount[];
}

export interface AutomationsResponse {
  success: boolean;
  count: number;
  data: AutomationRule[];
}

export interface HealthResponse {
  status: string;
  message: string;
  timestamp: string;
}

export type ExecutionStatus = "ELIGIBLE" | "SKIPPED" | "SUCCESS" | "FAILED";

export interface ActivityExecution {
  id: string;
  automationRuleId: string;
  instagramAccountId: string | null;
  commentId: string;
  commenterId: string;
  commenterUsername?: string | null;
  status: ExecutionStatus;
  skipReason: string | null;
  messageId: string | null;
  executedAt: string;
  automationRule?: {
    id: string;
    name: string;
    matchType: KeywordMatchType;
    keywords: string[];
    targetType: PostTargetType;
    instagramAccountId: string;
    instagramAccount?: {
      id: string;
      username: string;
      instagramId: string;
    } | null;
  } | null;
}

export interface ActivitySummary {
  totalProcessed: number;
  dmsSent: number;
  failed: number;
  skipped: number;
  eligible: number;
}

export interface RuleActivityStats {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
}

export interface ActivityResponse {
  success: boolean;
  count: number;
  total: number;
  summary: ActivitySummary;
  byRule: Record<string, RuleActivityStats>;
  data: ActivityExecution[];
}

export interface InstagramMediaItem {
  id: string;
  caption: string | null;
  mediaType: string;
  mediaProductType: string | null;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string | null;
  timestamp: string | null;
}

export interface InstagramMediaResponse {
  success: boolean;
  count: number;
  nextCursor: string | null;
  data: InstagramMediaItem[];
}

export interface SimulateAutomationInput {
  instagramAccountId: string;
  commentText: string;
  mediaId?: string;
  commenterUsername?: string;
}

export interface SimulateEvaluatedRule {
  ruleId: string;
  name: string;
  isActive: boolean;
  priority: number;
  status:
    | "MATCHED"
    | "NO_MATCH"
    | "EXCLUDED_KEYWORD"
    | "TARGET_MISMATCH"
    | "ACCOUNT_MISMATCH"
    | "INACTIVE_RULE";
  matchedKeyword: string | null;
  excludedKeyword: string | null;
  reason: string | null;
}

export interface SimulateAutomationResult {
  executionStatus: "ELIGIBLE" | "SKIPPED";
  skipReason: string | null;
  matchedKeyword: string | null;
  selectedRule: {
    id: string;
    name: string;
    matchType: KeywordMatchType;
    renderedDm: string | null;
    renderedPublicReply: string | null;
    ctaButton: {
      label: string;
      url: string;
    } | null;
  } | null;
  evaluatedRules: SimulateEvaluatedRule[];
}

export interface AccountStatus {
  userId: string;
  email: string;
  planTier: "STARTER" | "PRO";
  accountLimit: number;
  isSuspended: boolean;
  maintenanceMode: boolean;
  broadcastBanner: string | null;
  allowNewIgConnections: boolean;
  subscription: {
    id: string;
    planTier: "STARTER" | "PRO";
    status: string;
    amountInr: number;
    gatewayRef: string | null;
    currentPeriodEnd: string | null;
  } | null;
}

export interface UserSupportTicket {
  id: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  category: "BILLING" | "WEBHOOK" | "BUG" | "ABUSE" | "FEATURE";
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketInput {
  subject: string;
  message: string;
  category?: "BILLING" | "WEBHOOK" | "BUG" | "ABUSE" | "FEATURE";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
}

export interface CreateRazorpayOrderResponse {
  success: boolean;
  order_id: string;
  amount: number;
  currency: string;
}

export interface VerifyRazorpayPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyRazorpayPaymentResponse {
  success: boolean;
  verified: boolean;
  planTier: "STARTER" | "PRO";
  accountLimit: number;
  order_id: string;
  payment_id: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  code?: string;

  constructor(message: string, status: number, details?: unknown, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export function useApiClient() {
  const { getToken } = useAuth();
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  const request = useCallback(
    async <T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> => {
      const token = await getToken();

      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
      }

      const url = endpoint.startsWith("http")
        ? endpoint
        : `${apiBaseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

      const response = await fetch(url, {
        ...options,
        headers,
      });

      let body: unknown = null;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        body = await response.json();
      } else {
        body = await response.text();
      }

      if (!response.ok) {
        const parsed = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
        const message =
          (parsed && typeof parsed.error === "string" && parsed.error) ||
          (parsed && typeof parsed.message === "string" && parsed.message) ||
          `Request failed with status ${response.status}`;
        const code = parsed && typeof parsed.code === "string" ? parsed.code : undefined;
        throw new ApiError(message, response.status, parsed?.details, code);
      }

      return body as T;
    },
    [getToken, apiBaseUrl],
  );

  const getConnectedAccounts = useCallback(async (): Promise<InstagramAccount[]> => {
    const res = await request<AccountsResponse>("/api/instagram/accounts");
    return res.data || [];
  }, [request]);

  const getConnectUrl = useCallback(async (): Promise<string> => {
    const res = await request<ConnectResponse>("/api/instagram/connect");
    return res.authUrl;
  }, [request]);

  const reconnectAccount = useCallback(
    async (accountId: string): Promise<string> => {
      const res = await request<{ success: boolean; authUrl: string }>(
        `/api/instagram/accounts/${accountId}/reconnect`,
        { method: "POST" },
      );
      return res.authUrl;
    },
    [request],
  );

  const refreshAccountToken = useCallback(
    async (accountId: string): Promise<InstagramAccount> => {
      const res = await request<{ success: boolean; data: InstagramAccount }>(
        `/api/instagram/accounts/${accountId}/refresh`,
        { method: "POST" },
      );
      return res.data;
    },
    [request],
  );

  const disconnectAccount = useCallback(
    async (accountId: string): Promise<void> => {
      await request(`/api/instagram/accounts/${accountId}`, {
        method: "DELETE",
      });
    },
    [request],
  );

  const retryWebhookSubscription = useCallback(
    async (accountId: string): Promise<InstagramAccount> => {
      const res = await request<{ success: boolean; data: InstagramAccount }>(
        `/api/instagram/accounts/${accountId}/subscribe-webhooks`,
        { method: "POST" },
      );
      return res.data;
    },
    [request],
  );

  const getAutomations = useCallback(
    async (filters?: { instagramAccountId?: string; isActive?: boolean }): Promise<AutomationRule[]> => {
      const params = new URLSearchParams();
      if (filters?.instagramAccountId) {
        params.set("instagramAccountId", filters.instagramAccountId);
      }
      if (filters?.isActive !== undefined) {
        params.set("isActive", String(filters.isActive));
      }
      const query = params.toString();
      const res = await request<AutomationsResponse>(
        query ? `/api/automations?${query}` : "/api/automations",
      );
      return res.data || [];
    },
    [request],
  );

  const createAutomation = useCallback(
    async (input: CreateAutomationInput): Promise<AutomationRule> => {
      const res = await request<{ success: boolean; data: AutomationRule }>("/api/automations", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return res.data;
    },
    [request],
  );

  const updateAutomation = useCallback(
    async (id: string, input: UpdateAutomationInput): Promise<AutomationRule> => {
      const res = await request<{ success: boolean; data: AutomationRule }>(
        `/api/automations/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        },
      );
      return res.data;
    },
    [request],
  );

  const updateAutomationStatus = useCallback(
    async (id: string, isActive: boolean): Promise<AutomationRule> => {
      const res = await request<{ success: boolean; data: AutomationRule }>(
        `/api/automations/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive }),
        },
      );
      return res.data;
    },
    [request],
  );

  const deleteAutomation = useCallback(
    async (id: string): Promise<void> => {
      await request(`/api/automations/${id}`, {
        method: "DELETE",
      });
    },
    [request],
  );

  const getApiHealth = useCallback(async (): Promise<HealthResponse> => {
    return request<HealthResponse>("/health");
  }, [request]);

  const getActivity = useCallback(
    async (filters?: {
      status?: ExecutionStatus;
      instagramAccountId?: string;
      automationRuleId?: string;
      limit?: number;
      offset?: number;
    }): Promise<ActivityResponse> => {
      const params = new URLSearchParams();
      if (filters?.status) params.set("status", filters.status);
      if (filters?.instagramAccountId) params.set("instagramAccountId", filters.instagramAccountId);
      if (filters?.automationRuleId) params.set("automationRuleId", filters.automationRuleId);
      if (filters?.limit !== undefined) params.set("limit", String(filters.limit));
      if (filters?.offset !== undefined) params.set("offset", String(filters.offset));
      const query = params.toString();
      return request<ActivityResponse>(query ? `/api/activity?${query}` : "/api/activity");
    },
    [request],
  );

  const getAccountMedia = useCallback(
    async (
      accountId: string,
      options?: { limit?: number; after?: string },
    ): Promise<InstagramMediaResponse> => {
      const params = new URLSearchParams();
      if (options?.limit !== undefined) params.set("limit", String(options.limit));
      if (options?.after) params.set("after", options.after);
      const query = params.toString();
      return request<InstagramMediaResponse>(
        query
          ? `/api/instagram/accounts/${accountId}/media?${query}`
          : `/api/instagram/accounts/${accountId}/media`,
      );
    },
    [request],
  );

  const simulateAutomation = useCallback(
    async (input: SimulateAutomationInput): Promise<SimulateAutomationResult> => {
      const res = await request<{ success: boolean; data: SimulateAutomationResult }>(
        "/api/automations/simulate",
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      );
      return res.data;
    },
    [request],
  );

  const getAccountStatus = useCallback(async (): Promise<AccountStatus> => {
    const res = await request<{ success: boolean; data: AccountStatus }>("/api/account/status");
    return res.data;
  }, [request]);

  const redeemCoupon = useCallback(
    async (code: string): Promise<{ message: string; planTier: "STARTER" | "PRO"; accountLimit: number }> => {
      const res = await request<{
        success: boolean;
        message: string;
        data: { planTier: "STARTER" | "PRO"; accountLimit: number };
      }>("/api/account/redeem-coupon", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      return {
        message: res.message,
        planTier: res.data.planTier,
        accountLimit: res.data.accountLimit,
      };
    },
    [request],
  );

  const getUserTickets = useCallback(async (): Promise<UserSupportTicket[]> => {
    const res = await request<{ success: boolean; data: UserSupportTicket[] }>("/api/support");
    return res.data || [];
  }, [request]);

  const createSupportTicket = useCallback(
    async (input: CreateSupportTicketInput): Promise<UserSupportTicket> => {
      const res = await request<{ success: boolean; data: UserSupportTicket }>("/api/support", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return res.data;
    },
    [request],
  );

  const createRazorpayOrder = useCallback(
    async (input: { amount?: number; currency?: "INR"; receipt?: string } = {}) => {
      return request<CreateRazorpayOrderResponse>("/api/create-order", {
        method: "POST",
        body: JSON.stringify({
          amount: input.amount ?? 5000,
          currency: input.currency ?? "INR",
          ...(input.receipt ? { receipt: input.receipt } : {}),
        }),
      });
    },
    [request],
  );

  const verifyRazorpayPayment = useCallback(
    async (input: VerifyRazorpayPaymentInput) => {
      return request<VerifyRazorpayPaymentResponse>("/api/verify-payment", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    [request],
  );

  return {
    request,
    getConnectedAccounts,
    getConnectUrl,
    reconnectAccount,
    refreshAccountToken,
    disconnectAccount,
    retryWebhookSubscription,
    getAutomations,
    createAutomation,
    updateAutomation,
    updateAutomationStatus,
    deleteAutomation,
    getApiHealth,
    getActivity,
    getAccountMedia,
    simulateAutomation,
    getAccountStatus,
    redeemCoupon,
    getUserTickets,
    createSupportTicket,
    createRazorpayOrder,
    verifyRazorpayPayment,
  };
}
