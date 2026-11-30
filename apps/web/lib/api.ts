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

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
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
        throw new ApiError(message, response.status, parsed?.details);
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
  };
}
