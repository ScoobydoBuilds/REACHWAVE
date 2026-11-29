"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback } from "react";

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

      let body: any;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        body = await response.json();
      } else {
        body = await response.text();
      }

      if (!response.ok) {
        const message =
          (typeof body === "object" && body !== null && (body.error || body.message)) ||
          `Request failed with status ${response.status}`;
        throw new ApiError(message, response.status, typeof body === "object" ? body.details : undefined);
      }

      return body as T;
    },
    [getToken, apiBaseUrl]
  );

  const getConnectedAccounts = useCallback(async (): Promise<InstagramAccount[]> => {
    const res = await request<AccountsResponse>("/api/instagram/accounts");
    return res.data || [];
  }, [request]);

  const getConnectUrl = useCallback(async (): Promise<string> => {
    const res = await request<ConnectResponse>("/api/instagram/connect");
    return res.authUrl;
  }, [request]);

  const disconnectAccount = useCallback(
    async (accountId: string): Promise<void> => {
      await request(`/api/instagram/accounts/${accountId}`, {
        method: "DELETE",
      });
    },
    [request]
  );

  const retryWebhookSubscription = useCallback(
    async (accountId: string): Promise<InstagramAccount> => {
      const res = await request<{ success: boolean; data: InstagramAccount }>(
        `/api/instagram/accounts/${accountId}/subscribe-webhooks`,
        { method: "POST" }
      );
      return res.data;
    },
    [request]
  );

  return {
    request,
    getConnectedAccounts,
    getConnectUrl,
    disconnectAccount,
    retryWebhookSubscription,
  };
}
