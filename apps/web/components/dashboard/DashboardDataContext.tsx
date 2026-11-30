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
  type AutomationRule,
  type CreateAutomationInput,
  type InstagramAccount,
  type UpdateAutomationInput,
} from "../../lib/api";

interface DashboardContextValue {
  accounts: InstagramAccount[];
  automations: AutomationRule[];
  isLoading: boolean;
  isRefreshing: boolean;
  isConnectingInstagram: boolean;
  error: string | null;
  successBanner: string | null;
  clearError: () => void;
  clearSuccessBanner: () => void;
  setSuccessBanner: (msg: string | null) => void;
  refreshAll: () => Promise<void>;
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
  openCreateModal: () => void;
  openEditModal: (rule: AutomationRule) => void;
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
  } = useApiClient();

  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnectingInstagram, setIsConnectingInstagram] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);

  const fetchAllData = useCallback(
    async (background = false) => {
      if (!isAuthLoaded || !isSignedIn || !user) return;
      try {
        if (background) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setError(null);

        const [fetchedAccounts, fetchedAutomations] = await Promise.all([
          getConnectedAccounts(),
          getAutomations(),
        ]);

        setAccounts(fetchedAccounts);
        setAutomations(fetchedAutomations);
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : "Failed to load dashboard data from API";
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [getAutomations, getConnectedAccounts, isAuthLoaded, isSignedIn, user],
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
      setError(null);
      const authUrl = await getConnectUrl();
      if (authUrl) {
        window.location.href = authUrl;
      }
    } catch (err) {
      setIsConnectingInstagram(false);
      const message =
        err instanceof ApiError ? err.message : "Failed to initiate Instagram connection";
      setError(message);
    }
  }, [getConnectUrl]);

  const reconnectInstagram = useCallback(
    async (accountId: string) => {
      try {
        setIsConnectingInstagram(true);
        setError(null);
        const authUrl = await reconnectAccount(accountId);
        if (authUrl) {
          window.location.href = authUrl;
        }
      } catch (err) {
        setIsConnectingInstagram(false);
        const message =
          err instanceof ApiError ? err.message : "Failed to start Instagram reconnection";
        setError(message);
      }
    },
    [reconnectAccount],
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
      setAccounts((prev) => prev.filter((acc) => acc.id !== accountId));
      setAutomations((prev) =>
        prev.filter((rule) => rule.instagramAccountId !== accountId),
      );
      setSuccessBanner("Instagram account disconnected.");
    },
    [disconnectAccount],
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
        const message =
          err instanceof ApiError ? err.message : "Failed to update automation status";
        setError(message);
        throw err;
      }
    },
    [automations, updateAutomationStatus],
  );

  const deleteAutomationRule = useCallback(
    async (ruleId: string) => {
      await deleteAutomation(ruleId);
      setAutomations((prev) => prev.filter((item) => item.id !== ruleId));
      setSuccessBanner("Automation deleted.");
    },
    [deleteAutomation],
  );

  const openCreateModal = useCallback(() => {
    setEditingRule(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((rule: AutomationRule) => {
    setEditingRule(rule);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingRule(null);
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      accounts,
      automations,
      isLoading,
      isRefreshing,
      isConnectingInstagram,
      error,
      successBanner,
      clearError: () => setError(null),
      clearSuccessBanner: () => setSuccessBanner(null),
      setSuccessBanner,
      refreshAll,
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
      openCreateModal,
      openEditModal,
      closeModal,
    }),
    [
      accounts,
      automations,
      closeModal,
      connectInstagram,
      deleteAutomationRule,
      disconnectInstagramAccount,
      editingRule,
      error,
      isConnectingInstagram,
      isLoading,
      isRefreshing,
      modalOpen,
      openCreateModal,
      openEditModal,
      reconnectInstagram,
      refreshAccountToken,
      refreshAll,
      retryWebhookSetup,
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
