"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  useApiClient,
  type ActivityExecution,
  type ActivitySummary,
  type AutomationRule,
  type CreateAutomationInput,
  type InstagramAccount,
  type RuleActivityStats,
  type UpdateAutomationInput,
} from "../../lib/api";

const EMPTY_SUMMARY: ActivitySummary = {
  totalProcessed: 0,
  dmsSent: 0,
  failed: 0,
  skipped: 0,
  eligible: 0,
};

export type DashboardErrorKind =
  | "unreachable"
  | "unauthorized"
  | "bad_request"
  | "not_found"
  | "server"
  | "unknown";

export interface DashboardErrorInfo {
  kind: DashboardErrorKind;
  statusCode?: number;
  badge: string;
  title: string;
  message: string;
  hint: string;
  healthStatus?: "up" | "down";
}

function classifyError(
  err: unknown,
  fallbackMessage: string,
  options: { healthStatus?: "up" | "down"; apiBaseUrl: string },
): DashboardErrorInfo {
  if (err instanceof ApiError) {
    if (err.status === 401 || err.status === 403) {
      return {
        kind: "unauthorized",
        statusCode: err.status,
        badge: String(err.status),
        title: err.status === 401 ? "Session Expired or Unauthorized" : "Access Denied",
        message: err.message,
        hint: "Clerk rejected or expired this session token. Try refreshing or signing back in.",
      };
    }

    if (err.status === 404) {
      return {
        kind: "not_found",
        statusCode: 404,
        badge: "404",
        title: "API Route or Resource Not Found",
        message: err.message,
        hint: "Verify the backend server has the latest routes and the requested item still exists.",
      };
    }

    if (err.status >= 400 && err.status < 500) {
      return {
        kind: "bad_request",
        statusCode: err.status,
        badge: String(err.status),
        title: "Invalid Request or Account State",
        message: err.message,
        hint: "Check the form fields or verify your Instagram account connection status.",
      };
    }

    return {
      kind: "server",
      statusCode: err.status,
      badge: String(err.status),
      title: "Backend Server Error",
      message: err.message,
      hint: "Express returned a server failure. Check backend terminal logs and database connectivity.",
    };
  }

  if (options.healthStatus === "down") {
    return {
      kind: "unreachable",
      badge: "OFF",
      title: "API Server Unreachable",
      message: `Could not connect to the Reachwave backend (${options.apiBaseUrl}).`,
      hint: "Automatic /health check failed. Make sure the Express API is running (pnpm dev or pnpm --filter api dev).",
      healthStatus: "down",
    };
  }

  if (options.healthStatus === "up") {
    return {
      kind: "unknown",
      badge: "ERR",
      title: "Request Interrupted",
      message: err instanceof Error && err.message ? err.message : fallbackMessage,
      hint: "/health responded normally, so the Express server is online — click Retry to reload.",
      healthStatus: "up",
    };
  }

  return {
    kind: "unknown",
    badge: "ERR",
    title: "Unexpected Request Error",
    message: err instanceof Error && err.message ? err.message : fallbackMessage,
    hint: "Try again in a moment, or check the browser console for details.",
  };
}

interface DashboardContextValue {
  accounts: InstagramAccount[];
  automations: AutomationRule[];
  activity: ActivityExecution[];
  activitySummary: ActivitySummary;
  ruleStats: Record<string, RuleActivityStats>;
  planTier: "STARTER" | "PRO";
  accountLimit: number;
  maintenanceMode: boolean;
  broadcastBanner: string | null;
  allowNewIgConnections: boolean;
  isAccountSuspended: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  isConnectingInstagram: boolean;
  error: string | null;
  errorDetails: DashboardErrorInfo | null;
  successBanner: string | null;
  clearError: () => void;
  clearSuccessBanner: () => void;
  setSuccessBanner: (msg: string | null) => void;
  refreshAll: () => Promise<void>;
  redeemCouponCode: (code: string) => Promise<void>;
  connectInstagram: () => Promise<void>;
  reconnectInstagram: (accountId: string) => Promise<void>;
  refreshAccountToken: (accountId: string) => Promise<InstagramAccount>;
  retryWebhookSetup: (accountId: string) => Promise<InstagramAccount>;
  disconnectInstagramAccount: (accountId: string) => Promise<void>;
  saveAutomation: (
    input: CreateAutomationInput | UpdateAutomationInput,
    editingId?: string,
  ) => Promise<AutomationRule>;
  toggleAutomationStatus: (ruleId: string, nextActive: boolean) => Promise<void>;
  deleteAutomationRule: (ruleId: string) => Promise<void>;
  modalOpen: boolean;
  editingRule: AutomationRule | null;
  duplicateDraft: AutomationRule | null;
  openCreateModal: () => void;
  openEditModal: (rule: AutomationRule) => void;
  openDuplicateModal: (rule: AutomationRule) => void;
  closeModal: () => void;
}

const DashboardDataContext = createContext<DashboardContextValue | null>(null);

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { user, isLoaded: isUserLoaded } = useUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    getConnectedAccounts,
    getConnectUrl,
    reconnectAccount,
    refreshAccountToken: refreshTokenApi,
    disconnectAccount,
    retryWebhookSubscription,
    getAutomations,
    createAutomation,
    updateAutomation,
    updateAutomationStatus,
    deleteAutomation,
    getActivity,
    getApiHealth,
    getAccountStatus,
    redeemCoupon,
  } = useApiClient();

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [activity, setActivity] = useState<ActivityExecution[]>([]);
  const [activitySummary, setActivitySummary] = useState<ActivitySummary>(EMPTY_SUMMARY);
  const [ruleStats, setRuleStats] = useState<Record<string, RuleActivityStats>>({});
  const [planTier, setPlanTier] = useState<"STARTER" | "PRO">("STARTER");
  const [accountLimit, setAccountLimit] = useState<number>(1);
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(false);
  const [broadcastBanner, setBroadcastBanner] = useState<string | null>(null);
  const [allowNewIgConnections, setAllowNewIgConnections] = useState<boolean>(true);
  const [isAccountSuspended, setIsAccountSuspended] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnectingInstagram, setIsConnectingInstagram] = useState(false);
  const [errorDetails, setErrorDetails] = useState<DashboardErrorInfo | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [duplicateDraft, setDuplicateDraft] = useState<AutomationRule | null>(null);

  const clearError = useCallback(() => {
    setErrorDetails(null);
  }, []);

  const reportError = useCallback(
    async (err: unknown, fallbackMessage: string, probeHealth = false) => {
      let healthStatus: "up" | "down" | undefined;
      if (probeHealth && !(err instanceof ApiError)) {
        try {
          const health = await getApiHealth();
          healthStatus = health?.status === "success" ? "up" : "down";
        } catch (healthErr) {
          if (healthErr instanceof ApiError && healthErr.status >= 500) {
            setErrorDetails(
              classifyError(healthErr, fallbackMessage, { apiBaseUrl }),
            );
            return;
          }
          healthStatus = "down";
        }
      }
      setErrorDetails(
        classifyError(err, fallbackMessage, { healthStatus, apiBaseUrl }),
      );
    },
    [apiBaseUrl, getApiHealth],
  );

  const fetchAllData = useCallback(
    async (background = false) => {
      if (!isAuthLoaded || !isSignedIn || !user) return;
      try {
        if (background) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setErrorDetails(null);

        const [fetchedAccounts, fetchedAutomations, activityRes, accountStatus] = await Promise.all([
          getConnectedAccounts(),
          getAutomations(),
          getActivity({ limit: 50 }),
          getAccountStatus(),
        ]);

        setIsAccountSuspended(false);
        setAccounts(fetchedAccounts);
        setAutomations(fetchedAutomations);
        setActivity(activityRes.data || []);
        setActivitySummary(activityRes.summary || EMPTY_SUMMARY);
        setRuleStats(activityRes.byRule || {});
        setPlanTier(accountStatus.planTier);
        setAccountLimit(accountStatus.accountLimit);
        setMaintenanceMode(accountStatus.maintenanceMode);
        setBroadcastBanner(accountStatus.broadcastBanner);
        setAllowNewIgConnections(accountStatus.allowNewIgConnections);
      } catch (err) {
        if (err instanceof ApiError && err.code === "ACCOUNT_SUSPENDED") {
          setIsAccountSuspended(true);
        }
        await reportError(
          err,
          "Failed to load dashboard data from API.",
          true,
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      getAccountStatus,
      getActivity,
      getAutomations,
      getConnectedAccounts,
      isAuthLoaded,
      isSignedIn,
      reportError,
      user,
    ],
  );

  const redeemCouponCode = useCallback(
    async (code: string) => {
      const res = await redeemCoupon(code);
      setPlanTier(res.planTier);
      setAccountLimit(res.accountLimit);
      setSuccessBanner(res.message);
      await fetchAllData(true);
    },
    [fetchAllData, redeemCoupon],
  );

  useEffect(() => {
    if (isAuthLoaded && isSignedIn && isUserLoaded && user) {
      fetchAllData(false);
    }
  }, [fetchAllData, isAuthLoaded, isSignedIn, isUserLoaded, user]);

  useEffect(() => {
    if (searchParams.get("connected") === "true") {
      setSuccessBanner("Instagram account connected and webhooks configured.");
      router.replace("/dashboard", { scroll: false });
    }
  }, [router, searchParams]);

  const refreshAll = useCallback(async () => {
    await fetchAllData(true);
  }, [fetchAllData]);

  const connectInstagram = useCallback(async () => {
    try {
      setIsConnectingInstagram(true);
      setErrorDetails(null);
      const authUrl = await getConnectUrl();
      if (authUrl) {
        window.location.href = authUrl;
      }
    } catch (err) {
      setIsConnectingInstagram(false);
      await reportError(err, "Failed to initiate Instagram connection.", true);
    }
  }, [getConnectUrl, reportError]);

  const reconnectInstagram = useCallback(
    async (accountId: string) => {
      try {
        setIsConnectingInstagram(true);
        setErrorDetails(null);
        const authUrl = await reconnectAccount(accountId);
        if (authUrl) {
          window.location.href = authUrl;
        }
      } catch (err) {
        setIsConnectingInstagram(false);
        await reportError(err, "Failed to start Instagram reconnection.", true);
      }
    },
    [reconnectAccount, reportError],
  );

  const refreshAccountToken = useCallback(
    async (accountId: string): Promise<InstagramAccount> => {
      const updated = await refreshTokenApi(accountId);
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === accountId ? { ...acc, ...updated } : acc)),
      );
      setSuccessBanner(`Token verified for @${updated.username}.`);
      return updated;
    },
    [refreshTokenApi],
  );

  const retryWebhookSetup = useCallback(
    async (accountId: string): Promise<InstagramAccount> => {
      const updated = await retryWebhookSubscription(accountId);
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === accountId ? { ...acc, ...updated } : acc)),
      );
      setSuccessBanner(`Webhook subscription active for @${updated.username}.`);
      return updated;
    },
    [retryWebhookSubscription],
  );

  const disconnectInstagramAccount = useCallback(
    async (accountId: string) => {
      await disconnectAccount(accountId);
      await fetchAllData(true);
      setSuccessBanner("Instagram account disconnected.");
    },
    [disconnectAccount, fetchAllData],
  );

  const saveAutomation = useCallback(
    async (
      input: CreateAutomationInput | UpdateAutomationInput,
      editingId?: string,
    ): Promise<AutomationRule> => {
      if (editingId) {
        const updated = await updateAutomation(editingId, input);
        await fetchAllData(true);
        setSuccessBanner(`Updated automation "${updated.name}".`);
        return updated;
      }

      const created = await createAutomation(input as CreateAutomationInput);
      await fetchAllData(true);
      setSuccessBanner(`Created automation "${created.name}".`);
      return created;
    },
    [createAutomation, fetchAllData, updateAutomation],
  );

  const toggleAutomationStatus = useCallback(
    async (ruleId: string, nextActive: boolean) => {
      const previous = automations;
      setAutomations((prev) =>
        prev.map((item) =>
          item.id === ruleId ? { ...item, isActive: nextActive } : item,
        ),
      );

      try {
        const updated = await updateAutomationStatus(ruleId, nextActive);
        setAutomations((prev) =>
          prev.map((item) =>
            item.id === ruleId ? { ...item, isActive: updated.isActive } : item,
          ),
        );
      } catch (err) {
        setAutomations(previous);
        await reportError(err, "Failed to update automation status.", true);
        throw err;
      }
    },
    [automations, reportError, updateAutomationStatus],
  );

  const deleteAutomationRule = useCallback(
    async (ruleId: string) => {
      await deleteAutomation(ruleId);
      await fetchAllData(true);
      setSuccessBanner("Automation deleted.");
    },
    [deleteAutomation, fetchAllData],
  );

  const openCreateModal = useCallback(() => {
    setEditingRule(null);
    setDuplicateDraft(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((rule: AutomationRule) => {
    setDuplicateDraft(null);
    setEditingRule(rule);
    setModalOpen(true);
  }, []);

  const openDuplicateModal = useCallback((rule: AutomationRule) => {
    setEditingRule(null);
    setDuplicateDraft(rule);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingRule(null);
    setDuplicateDraft(null);
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      accounts,
      automations,
      activity,
      activitySummary,
      ruleStats,
      planTier,
      accountLimit,
      maintenanceMode,
      broadcastBanner,
      allowNewIgConnections,
      isAccountSuspended,
      isLoading,
      isRefreshing,
      isConnectingInstagram,
      error: errorDetails?.message ?? null,
      errorDetails,
      successBanner,
      clearError,
      clearSuccessBanner: () => setSuccessBanner(null),
      setSuccessBanner,
      refreshAll,
      redeemCouponCode,
      connectInstagram,
      reconnectInstagram,
      refreshAccountToken,
      retryWebhookSetup,
      disconnectInstagramAccount,
      saveAutomation,
      toggleAutomationStatus,
      deleteAutomationRule,
      modalOpen,
      editingRule,
      duplicateDraft,
      openCreateModal,
      openEditModal,
      openDuplicateModal,
      closeModal,
    }),
    [
      accounts,
      accountLimit,
      activity,
      activitySummary,
      allowNewIgConnections,
      automations,
      broadcastBanner,
      clearError,
      closeModal,
      connectInstagram,
      deleteAutomationRule,
      disconnectInstagramAccount,
      duplicateDraft,
      editingRule,
      errorDetails,
      isAccountSuspended,
      isConnectingInstagram,
      isLoading,
      isRefreshing,
      maintenanceMode,
      modalOpen,
      openCreateModal,
      openDuplicateModal,
      openEditModal,
      planTier,
      reconnectInstagram,
      redeemCouponCode,
      refreshAccountToken,
      refreshAll,
      retryWebhookSetup,
      ruleStats,
      saveAutomation,
      successBanner,
      toggleAutomationStatus,
    ],
  );

  return (
    <DashboardDataContext.Provider value={value}>
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error("useDashboardData must be used inside DashboardDataProvider");
  }
  return ctx;
}
