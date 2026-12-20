"use client";

import {
  Activity,
  Bell,
  Eye,
  IndianRupee,
  LifeBuoy,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, useApiClient } from "../../lib/api";
import { ReachwaveLogoMark } from "../ReachwaveVisuals";

type TabId =
  | "overview"
  | "users"
  | "billing"
  | "automations"
  | "support"
  | "security"
  | "system";

interface OverviewData {
  kpis: {
    totalUsers: number;
    newUsers7d: number;
    proUsers: number;
    mrrInr: number;
    totalIgAccounts: number;
    activeRules: number;
    totalRules: number;
    sent30d: number;
    failed30d: number;
    skipped30d: number;
    deliveryRate: number;
  };
  health: {
    apiStatus: string;
    dbStatus: string;
    webhookErrors: number;
    expiringTokens: number;
    lockCount: number;
  };
}

interface AdminUserRow {
  id: string;
  clerkId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  planTier: "STARTER" | "PRO";
  isSuspended: boolean;
  createdAt: string;
  instagramAccounts: {
    id: string;
    username: string;
    webhookSubscribed: boolean;
    webhookSetupError: string | null;
    isActive: boolean;
  }[];
  _count: { automationRules: number; instagramAccounts: number };
}

interface InspectedUserSnapshot {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  planTier: "STARTER" | "PRO";
  isSuspended: boolean;
  createdAt: string;
  instagramAccounts: {
    id: string;
    username: string;
    webhookSubscribed: boolean;
    webhookSetupError: string | null;
    isActive: boolean;
  }[];
  automationRules: {
    id: string;
    name: string;
    isActive: boolean;
    matchType: string;
    keywords: string[];
    dmCtaUrl: string | null;
    instagramAccount: { username: string };
  }[];
  recentExecutions: {
    id: string;
    commenterUsername: string | null;
    status: string;
    skipReason: string | null;
    executedAt: string;
    automationRule: { name: string };
  }[];
  supportTickets: {
    id: string;
    subject: string;
    status: string;
    priority: string;
  }[];
}

interface BillingData {
  summary: {
    mrrInr: number;
    activeCount: number;
    cancelledCount: number;
    pastDueCount: number;
  };
  subscriptions: {
    id: string;
    planTier: string;
    status: string;
    amountInr: number;
    gatewayRef: string | null;
    cancelReason: string | null;
    user: { email: string; firstName: string | null };
  }[];
  coupons: {
    id: string;
    code: string;
    discountLabel: string;
    percentOff: number;
    usedCount: number;
    maxUses: number;
    isActive: boolean;
  }[];
}

interface AutomationsData {
  rules: {
    id: string;
    name: string;
    isActive: boolean;
    matchType: string;
    keywords: string[];
    dmCtaUrl: string | null;
    instagramAccount: { username: string; webhookSubscribed: boolean };
    _count: { executions: number };
  }[];
  recentExecutions: {
    id: string;
    commenterUsername: string | null;
    status: string;
    skipReason: string | null;
    executedAt: string;
    automationRule: { name: string };
    instagramAccount: { username: string } | null;
  }[];
}

interface SupportTicketRow {
  id: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority: string;
  category: string;
  adminReply: string | null;
  createdAt: string;
  user: {
    email: string;
    firstName: string | null;
    instagramAccounts: {
      username: string;
      webhookSubscribed: boolean;
      webhookSetupError: string | null;
    }[];
  } | null;
}

interface SecurityData {
  auditLogs: {
    id: string;
    adminEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    ipAddress: string | null;
    createdAt: string;
  }[];
  blockedDomains: { id: string; domain: string }[];
  deletionRequests: {
    id: string;
    requestCode: string;
    targetHandle: string;
    status: string;
    completedAt: string | null;
  }[];
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Activity }[] = [
  { id: "overview", label: "Overview & Health", icon: Activity },
  { id: "users", label: "Users", icon: Users },
  { id: "billing", label: "Revenue & Plans", icon: IndianRupee },
  { id: "automations", label: "Automations & Meta", icon: Workflow },
  { id: "support", label: "Support & Complaints", icon: LifeBuoy },
  { id: "security", label: "Security & Compliance", icon: ShieldAlert },
  { id: "system", label: "System Tools & Alerts", icon: Sliders },
];

export function AdminDashboardClient() {
  const { request } = useApiClient();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [inspectedUser, setInspectedUser] = useState<InspectedUserSnapshot | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [billing, setBilling] = useState<BillingData | null>(null);
  const [automations, setAutomations] = useState<AutomationsData | null>(null);
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [ticketDrafts, setTicketDrafts] = useState<
    Record<string, { status: SupportTicketRow["status"]; adminReply: string }>
  >({});
  const [security, setSecurity] = useState<SecurityData | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const [couponCode, setCouponCode] = useState("");
  const [couponLabel, setCouponLabel] = useState("100% OFF");
  const [couponPercent, setCouponPercent] = useState(100);
  const [couponMaxUses, setCouponMaxUses] = useState(50);

  const [domainInput, setDomainInput] = useState("");
  const [deletionHandleInput, setDeletionHandleInput] = useState("");
  const [bannerText, setBannerText] = useState("");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const adminFetch = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T | null> => {
      try {
        const proxyPath = path.startsWith("/api/admin/")
          ? `/api/admin-proxy/${path.slice("/api/admin/".length)}`
          : path;
        const sameOriginUrl = `${window.location.origin}${proxyPath}`;
        const json = await request<{ success: boolean; data?: T; error?: string }>(
          sameOriginUrl,
          {
            ...init,
            credentials: "same-origin",
          }
        );
        if (!json.success) {
          notify(json.error || "Request failed");
          return null;
        }
        return json.data ?? null;
      } catch (err) {
        notify(err instanceof ApiError ? err.message : "Could not reach API server");
        return null;
      }
    },
    [request, notify]
  );

  const loadTab = useCallback(
    async (tab: TabId) => {
      setLoading(true);
      if (tab === "overview") {
        const data = await adminFetch<OverviewData>("/api/admin/overview");
        if (data) setOverview(data);
      } else if (tab === "users") {
        const data = await adminFetch<AdminUserRow[]>("/api/admin/users");
        if (data) setUsers(data);
      } else if (tab === "billing") {
        const data = await adminFetch<BillingData>("/api/admin/billing");
        if (data) setBilling(data);
      } else if (tab === "automations") {
        const data = await adminFetch<AutomationsData>("/api/admin/automations");
        if (data) setAutomations(data);
      } else if (tab === "support") {
        const data = await adminFetch<SupportTicketRow[]>("/api/admin/support");
        if (data) {
          setTickets(data);
          const drafts: Record<
            string,
            { status: SupportTicketRow["status"]; adminReply: string }
          > = {};
          for (const t of data) {
            drafts[t.id] = { status: t.status, adminReply: t.adminReply || "" };
          }
          setTicketDrafts(drafts);
        }
      } else if (tab === "security") {
        const data = await adminFetch<SecurityData>("/api/admin/security");
        if (data) setSecurity(data);
      } else if (tab === "system") {
        const data = await adminFetch<Record<string, string>>("/api/admin/system");
        if (data) {
          setSettings(data);
          setBannerText(data.broadcastBanner || "");
        }
      }
      setLoading(false);
    },
    [adminFetch]
  );

  useEffect(() => {
    void loadTab(activeTab);
  }, [activeTab, loadTab]);

  const handleInspectUser = async (u: AdminUserRow) => {
    const snapshot = await adminFetch<InspectedUserSnapshot>(
      `/api/admin/users/${u.id}/inspect`
    );
    if (snapshot) {
      setInspectedUser(snapshot);
      notify(`Loaded read-only workspace for ${u.email} (audit logged)`);
    }
  };

  const handleToggleSuspend = async (u: AdminUserRow) => {
    const next = !u.isSuspended;
    if (next && !window.confirm(`Suspend ${u.email}? This action is audit-logged.`)) return;
    const res = await adminFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isSuspended: next }),
    });
    if (res) {
      notify(next ? `Suspended ${u.email}` : `Unsuspended ${u.email}`);
      void loadTab("users");
    }
  };

  const handleTogglePlan = async (u: AdminUserRow) => {
    const nextTier = u.planTier === "PRO" ? "STARTER" : "PRO";
    const res = await adminFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ planTier: nextTier }),
    });
    if (res) {
      notify(`Updated ${u.email} to ${nextTier}`);
      void loadTab("users");
    }
  };

  const handleCreateCoupon = async () => {
    if (!couponCode.trim()) return;
    const res = await adminFetch("/api/admin/billing/coupons", {
      method: "POST",
      body: JSON.stringify({
        code: couponCode,
        discountLabel: couponLabel,
        percentOff: Number(couponPercent),
        maxUses: Number(couponMaxUses),
      }),
    });
    if (res) {
      setCouponCode("");
      notify(`Created coupon ${couponCode.toUpperCase()}`);
      void loadTab("billing");
    }
  };

  const handleToggleRule = async (id: string, isActive: boolean) => {
    const res = await adminFetch(`/api/admin/automations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !isActive }),
    });
    if (res) {
      notify(!isActive ? "Rule resumed" : "Rule emergency-paused");
      void loadTab("automations");
    }
  };

  const handleUpdateTicket = async (ticketId: string) => {
    const draft = ticketDrafts[ticketId];
    if (!draft) return;
    const res = await adminFetch(`/api/admin/support/${ticketId}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: draft.status,
        adminReply: draft.adminReply,
      }),
    });
    if (res) {
      notify("Saved ticket reply & status");
      void loadTab("support");
    }
  };

  const handleAddDomain = async () => {
    if (!domainInput.trim()) return;
    const res = await adminFetch("/api/admin/security/domains", {
      method: "POST",
      body: JSON.stringify({ domain: domainInput }),
    });
    if (res) {
      setDomainInput("");
      notify(`Blocked ${domainInput}`);
      void loadTab("security");
    }
  };

  const handleRemoveDomain = async (id: string) => {
    const res = await adminFetch(`/api/admin/security/domains/${id}`, { method: "DELETE" });
    if (res) {
      notify("Domain removed from blocklist");
      void loadTab("security");
    }
  };

  const handleQueueDeletion = async () => {
    if (!deletionHandleInput.trim()) return;
    const res = await adminFetch("/api/admin/security/deletions", {
      method: "POST",
      body: JSON.stringify({ targetHandle: deletionHandleInput }),
    });
    if (res) {
      setDeletionHandleInput("");
      notify("Queued Meta/GDPR data deletion request");
      void loadTab("security");
    }
  };

  const handlePurgeDeletion = async (id: string, handle: string) => {
    if (
      !window.confirm(
        `Permanently purge Instagram account, rules, and execution records for @${handle}?`
      )
    ) {
      return;
    }
    const res = await adminFetch(`/api/admin/security/deletions/${id}/purge`, {
      method: "POST",
    });
    if (res) {
      notify(`Purged @${handle} data (audit logged)`);
      void loadTab("security");
    }
  };

  const handleUpdateSetting = async (key: string, value: string, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    const res = await adminFetch("/api/admin/system/settings", {
      method: "PUT",
      body: JSON.stringify({ key, value }),
    });
    if (res) {
      setSettings((prev) => ({ ...prev, [key]: value }));
      notify(`Updated ${key}`);
    }
  };

  const handlePruneLocks = async () => {
    if (!window.confirm("Prune CommentReplyLock rows older than 30 days?")) return;
    const res = await adminFetch<{ deletedCount: number }>("/api/admin/system/prune-locks", {
      method: "POST",
    });
    if (res) notify(`Pruned ${res.deletedCount} old lock records`);
  };

  return (
    <div className="flex min-h-screen bg-[#f5f9ff] text-black">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-[268px] shrink-0 flex-col justify-between border-r-[1.5px] border-black bg-white px-4 py-5">
        <div>
          <div className="flex items-center gap-2.5 px-1.5 pb-6">
            <ReachwaveLogoMark size={34} />
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border-[1.5px] border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] uppercase">
              REACHWAVE
              <span className="rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-black">
                ADMIN
              </span>
            </span>
          </div>

          <nav className="space-y-1.5" aria-label="Admin Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] px-3.5 py-2.5 text-left text-sm font-bold transition-colors ${
                    active
                      ? "border-black bg-[#dceeff] text-black shadow-[0_2px_0_#000]"
                      : "border-transparent text-black/70 hover:bg-[#f2f7ff] hover:text-black"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border-[1.5px] border-black bg-[#e7faef] p-3 text-xs font-bold">
          <p className="font-extrabold">2-Person Allowlist Active</p>
          <p className="mt-0.5 text-[11px] text-black/70">
            Server-side Clerk ID gate · Audit logging ON
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {inspectedUser && (
          <div className="border-b-[1.5px] border-black bg-[#fff9db] px-7 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-extrabold">
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>
                  READ-ONLY WORKSPACE INSPECTOR — {inspectedUser.email} ({inspectedUser.planTier} ·{" "}
                  {inspectedUser.isSuspended ? "SUSPENDED" : "ACTIVE"})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black bg-black px-3 py-1 text-xs font-extrabold text-white"
              >
                <X className="h-3.5 w-3.5" /> Close Inspector
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
              <div className="rounded-xl border border-black bg-white p-3">
                <p className="font-black uppercase">
                  IG Accounts ({inspectedUser.instagramAccounts.length})
                </p>
                {inspectedUser.instagramAccounts.length === 0 ? (
                  <p className="mt-1 text-black/55">None connected</p>
                ) : (
                  inspectedUser.instagramAccounts.map((acc) => (
                    <p key={acc.id} className="mt-1 font-mono font-semibold">
                      @{acc.username} · {acc.isActive ? "Active" : "Paused"} ·{" "}
                      {acc.webhookSubscribed ? "Webhook OK" : acc.webhookSetupError || "Pending"}
                    </p>
                  ))
                )}
              </div>
              <div className="rounded-xl border border-black bg-white p-3">
                <p className="font-black uppercase">
                  Automation Rules ({inspectedUser.automationRules.length})
                </p>
                {inspectedUser.automationRules.length === 0 ? (
                  <p className="mt-1 text-black/55">No rules</p>
                ) : (
                  inspectedUser.automationRules.slice(0, 4).map((r) => (
                    <p key={r.id} className="mt-1 font-semibold">
                      {r.name} (@{r.instagramAccount.username}) · {r.isActive ? "ON" : "OFF"}
                    </p>
                  ))
                )}
              </div>
              <div className="rounded-xl border border-black bg-white p-3">
                <p className="font-black uppercase">
                  Recent Executions ({inspectedUser.recentExecutions.length}) &amp; Tickets (
                  {inspectedUser.supportTickets.length})
                </p>
                {inspectedUser.recentExecutions.slice(0, 3).map((ex) => (
                  <p key={ex.id} className="mt-1 font-mono text-[11px]">
                    {ex.status} · {ex.automationRule.name}
                    {ex.skipReason ? ` (${ex.skipReason})` : ""}
                  </p>
                ))}
                {inspectedUser.recentExecutions.length === 0 && (
                  <p className="mt-1 text-black/55">No executions yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-10 flex items-center justify-between border-b-[1.5px] border-black bg-white px-7 py-4">
          <div>
            <h1 className="text-xl font-black tracking-tight">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="text-xs font-semibold text-black/60">
              Reachwave internal operations &amp; security console
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadTab(activeTab)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-black bg-[#ffd731] px-4 py-2 text-xs font-extrabold shadow-[2px_3px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1440px] space-y-6 p-7">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8fbff] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Total Users</p>
                  <p className="mt-2 text-4xl font-black">{overview?.kpis.totalUsers ?? "—"}</p>
                  <span className="mt-3 inline-block rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[11px] font-extrabold">
                    +{overview?.kpis.newUsers7d ?? 0} this week
                  </span>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#dceeff] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Creator Pro</p>
                  <p className="mt-2 text-4xl font-black">{overview?.kpis.proUsers ?? "—"}</p>
                  <span className="mt-3 inline-block rounded-full border border-black bg-white px-2.5 py-0.5 text-[11px] font-extrabold">
                    ₹{overview?.kpis.mrrInr ?? 0} active MRR
                  </span>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#fff9db] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">DMs Sent (30d)</p>
                  <p className="mt-2 text-4xl font-black">{overview?.kpis.sent30d ?? "—"}</p>
                  <span className="mt-3 inline-block rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[11px] font-extrabold">
                    {overview?.kpis.deliveryRate ?? 100}% delivered
                  </span>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8eeff] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Active Rules</p>
                  <p className="mt-2 text-4xl font-black">{overview?.kpis.activeRules ?? "—"}</p>
                  <span className="mt-3 inline-block rounded-full border border-black bg-white px-2.5 py-0.5 text-[11px] font-extrabold">
                    {overview?.kpis.totalIgAccounts ?? 0} IG accounts
                  </span>
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="text-base font-black">Live Platform &amp; Meta Webhook Health</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border-[1.5px] border-black bg-[#f8fbff] p-3.5">
                    <p className="text-xs font-extrabold">API &amp; PostgreSQL</p>
                    <p className="mt-1 text-xs font-semibold text-black/60">
                      API: {overview?.health.apiStatus ?? "checking..."} · DB:{" "}
                      {overview?.health.dbStatus ?? "checking..."}
                    </p>
                  </div>
                  <div className="rounded-2xl border-[1.5px] border-black bg-[#f8fbff] p-3.5">
                    <p className="text-xs font-extrabold">CommentReplyLock</p>
                    <p className="mt-1 text-xs font-semibold text-black/60">
                      {overview?.health.lockCount ?? 0} active locks
                    </p>
                  </div>
                  <div className="rounded-2xl border-[1.5px] border-black bg-[#fff9db] p-3.5">
                    <p className="text-xs font-extrabold">Webhook Setup Errors</p>
                    <p className="mt-1 text-xs font-semibold text-black/70">
                      {overview?.health.webhookErrors ?? 0} accounts need attention
                    </p>
                  </div>
                  <div className="rounded-2xl border-[1.5px] border-black bg-[#fff9db] p-3.5">
                    <p className="text-xs font-extrabold">Expiring IG Tokens (7d)</p>
                    <p className="mt-1 text-xs font-semibold text-black/70">
                      {overview?.health.expiringTokens ?? 0} tokens expiring soon
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* USERS */}
          {activeTab === "users" && (
            <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
              <h2 className="mb-4 text-base font-black">User Directory ({users.length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b-[1.5px] border-black bg-[#f4f9ff] text-[11px] font-black uppercase">
                      <th className="p-3">User</th>
                      <th className="p-3">Plan</th>
                      <th className="p-3">IG Accounts</th>
                      <th className="p-3">Rules</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-black/10 font-semibold">
                        <td className="p-3">
                          <div className="font-extrabold">{u.firstName || "User"}</div>
                          <div className="font-mono text-[11px] text-black/60">{u.email}</div>
                        </td>
                        <td className="p-3">
                          <span className="rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[11px] font-extrabold">
                            {u.planTier}
                          </span>
                        </td>
                        <td className="p-3">
                          {u._count.instagramAccounts} / {u.planTier === "PRO" ? 5 : 1}
                        </td>
                        <td className="p-3">{u._count.automationRules}</td>
                        <td className="p-3">
                          <span
                            className={`rounded-full border border-black px-2.5 py-0.5 text-[11px] font-extrabold ${
                              u.isSuspended ? "bg-[#fb4903] text-white" : "bg-[#55db9c]"
                            }`}
                          >
                            {u.isSuspended ? "Suspended" : "Active"}
                          </span>
                        </td>
                        <td className="flex flex-wrap gap-1.5 p-3">
                          <button
                            type="button"
                            onClick={() => void handleInspectUser(u)}
                            className="cursor-pointer rounded-full border border-black bg-[#dceeff] px-2.5 py-1 text-[11px] font-extrabold"
                          >
                            Inspect Workspace
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePlan(u)}
                            className="cursor-pointer rounded-full border border-black bg-white px-2.5 py-1 text-[11px] font-extrabold"
                          >
                            {u.planTier === "PRO" ? "Set Starter" : "Grant Pro"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleSuspend(u)}
                            className="cursor-pointer rounded-full border border-black bg-[#fb4903] px-2.5 py-1 text-[11px] font-extrabold text-white"
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-black/50">
                          No users found yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BILLING */}
          {activeTab === "billing" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#fff9db] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">MRR</p>
                  <p className="mt-2 text-3xl font-black">₹{billing?.summary.mrrInr ?? 0}</p>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#dceeff] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Active Pro</p>
                  <p className="mt-2 text-3xl font-black">{billing?.summary.activeCount ?? 0}</p>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#fff0ea] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Cancelled</p>
                  <p className="mt-2 text-3xl font-black">{billing?.summary.cancelledCount ?? 0}</p>
                </div>
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8fbff] p-5 shadow-[4px_5px_0_#000]">
                  <p className="text-xs font-extrabold text-black/60 uppercase">Past Due</p>
                  <p className="mt-2 text-3xl font-black">{billing?.summary.pastDueCount ?? 0}</p>
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8eeff] p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-3 text-base font-black">
                  Promo &amp; Coupon Manager (Redeemable on /dashboard/pricing)
                </h2>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Code e.g. LAUNCH100"
                    className="rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold uppercase placeholder:normal-case"
                  />
                  <input
                    value={couponLabel}
                    onChange={(e) => setCouponLabel(e.target.value)}
                    placeholder="Label e.g. 100% OFF"
                    className="rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                  />
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={couponPercent}
                    onChange={(e) => setCouponPercent(Number(e.target.value))}
                    aria-label="Percent off"
                    className="w-24 rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                  />
                  <span className="text-xs font-extrabold">% off · Max uses:</span>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={couponMaxUses}
                    onChange={(e) => setCouponMaxUses(Number(e.target.value))}
                    aria-label="Maximum uses"
                    className="w-24 rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCreateCoupon()}
                    className="cursor-pointer rounded-full border-[1.5px] border-black bg-black px-4 py-2 text-xs font-extrabold text-white"
                  >
                    + Create Coupon
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(billing?.coupons || []).map((c) => (
                    <span
                      key={c.id}
                      className="rounded-full border-[1.5px] border-black bg-white px-3 py-1 font-mono text-xs font-bold"
                    >
                      {c.code} · {c.percentOff}% ({c.discountLabel}) · {c.usedCount}/{c.maxUses}{" "}
                      {c.isActive ? "Active" : "Exhausted"}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-4 text-base font-black">
                  Subscriptions &amp; Plan Grants ({billing?.subscriptions.length ?? 0})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-[1.5px] border-black bg-[#f4f9ff] text-[11px] font-black uppercase">
                        <th className="p-3">User</th>
                        <th className="p-3">Plan</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Reference</th>
                        <th className="p-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(billing?.subscriptions || []).map((sub) => (
                        <tr key={sub.id} className="border-b border-black/10 font-semibold">
                          <td className="p-3">{sub.user.email}</td>
                          <td className="p-3 font-extrabold">{sub.planTier}</td>
                          <td className="p-3">₹{sub.amountInr}</td>
                          <td className="p-3">
                            <span
                              className={`rounded-full border border-black px-2.5 py-0.5 text-[11px] font-extrabold ${
                                sub.status === "ACTIVE" ? "bg-[#55db9c]" : "bg-[#fff0ea]"
                              }`}
                            >
                              {sub.status}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px]">{sub.gatewayRef || "—"}</td>
                          <td className="p-3 text-black/65">{sub.cancelReason || "—"}</td>
                        </tr>
                      ))}
                      {(billing?.subscriptions || []).length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-black/50">
                            No subscriptions recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* AUTOMATIONS */}
          {activeTab === "automations" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-4 text-base font-black">
                  Global Automation Rules ({automations?.rules.length ?? 0})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-[1.5px] border-black bg-[#f4f9ff] text-[11px] font-black uppercase">
                        <th className="p-3">Rule</th>
                        <th className="p-3">IG Account</th>
                        <th className="p-3">CTA URL</th>
                        <th className="p-3">Executions</th>
                        <th className="p-3">State</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(automations?.rules || []).map((r) => (
                        <tr key={r.id} className="border-b border-black/10 font-semibold">
                          <td className="p-3 font-extrabold">{r.name}</td>
                          <td className="p-3 font-mono">@{r.instagramAccount.username}</td>
                          <td className="p-3 font-mono text-[11px]">{r.dmCtaUrl || "—"}</td>
                          <td className="p-3">{r._count.executions}</td>
                          <td className="p-3">
                            <span
                              className={`rounded-full border border-black px-2.5 py-0.5 text-[11px] font-extrabold ${
                                r.isActive ? "bg-[#55db9c]" : "bg-white"
                              }`}
                            >
                              {r.isActive ? "Active" : "Paused"}
                            </span>
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleRule(r.id, r.isActive)}
                              className="cursor-pointer rounded-full border border-black bg-[#fb4903] px-3 py-1 text-[11px] font-extrabold text-white"
                            >
                              {r.isActive ? "Emergency Pause" : "Resume"}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {(automations?.rules || []).length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-black/50">
                            No automation rules yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-4 text-base font-black">
                  Recent Webhook Executions ({automations?.recentExecutions.length ?? 0})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-[1.5px] border-black bg-[#f4f9ff] text-[11px] font-black uppercase">
                        <th className="p-3">Time</th>
                        <th className="p-3">IG Account</th>
                        <th className="p-3">Rule</th>
                        <th className="p-3">Commenter</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Skip / Error Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(automations?.recentExecutions || []).map((ex) => (
                        <tr key={ex.id} className="border-b border-black/10 font-semibold">
                          <td className="p-3 font-mono text-[11px]">
                            {new Date(ex.executedAt).toLocaleString()}
                          </td>
                          <td className="p-3 font-mono">
                            {ex.instagramAccount ? `@${ex.instagramAccount.username}` : "—"}
                          </td>
                          <td className="p-3">{ex.automationRule.name}</td>
                          <td className="p-3 font-mono">
                            {ex.commenterUsername ? `@${ex.commenterUsername}` : "—"}
                          </td>
                          <td className="p-3">
                            <span
                              className={`rounded-full border border-black px-2.5 py-0.5 text-[11px] font-extrabold ${
                                ex.status === "SUCCESS"
                                  ? "bg-[#55db9c]"
                                  : ex.status === "FAILED"
                                    ? "bg-[#fb4903] text-white"
                                    : "bg-[#ffd731]"
                              }`}
                            >
                              {ex.status}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px]">{ex.skipReason || "—"}</td>
                        </tr>
                      ))}
                      {(automations?.recentExecutions || []).length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-black/50">
                            No webhook executions recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUPPORT */}
          {activeTab === "support" && (
            <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
              <h2 className="mb-4 text-base font-black">
                Support Tickets &amp; Complaints ({tickets.length})
              </h2>
              <div className="space-y-4">
                {tickets.map((t) => {
                  const draft = ticketDrafts[t.id] || {
                    status: t.status,
                    adminReply: t.adminReply || "",
                  };
                  return (
                    <div
                      key={t.id}
                      className="rounded-2xl border-[1.5px] border-black bg-[#f8fbff] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold">{t.subject}</p>
                          <p className="font-mono text-[11px] text-black/60">
                            {t.user?.email || "Unknown user"} · {t.category} ·{" "}
                            {new Date(t.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span className="rounded-full border border-black bg-[#ffd731] px-2.5 py-0.5 text-[11px] font-extrabold">
                          {t.status} · {t.priority}
                        </span>
                      </div>

                      {t.user && t.user.instagramAccounts.length > 0 && (
                        <div className="mt-2 rounded-xl border border-black/15 bg-white px-3 py-2 font-mono text-[11px]">
                          IG Diagnostics:{" "}
                          {t.user.instagramAccounts
                            .map(
                              (a) =>
                                `@${a.username} (${
                                  a.webhookSubscribed
                                    ? "Webhook OK"
                                    : a.webhookSetupError || "Webhook Pending"
                                })`
                            )
                            .join(", ")}
                        </div>
                      )}

                      <p className="mt-2 text-xs font-semibold text-black/80">{t.message}</p>

                      <div className="mt-3 space-y-2 border-t border-black/10 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setTicketDrafts((prev) => ({
                                ...prev,
                                [t.id]: {
                                  ...draft,
                                  status: e.target.value as SupportTicketRow["status"],
                                },
                              }))
                            }
                            className="rounded-full border-[1.5px] border-black bg-white px-3 py-1 text-xs font-extrabold"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              setTicketDrafts((prev) => ({
                                ...prev,
                                [t.id]: {
                                  ...draft,
                                  adminReply:
                                    "Please open Dashboard → Instagram Account and click Reconnect Instagram to refresh your Meta permissions.",
                                },
                              }))
                            }
                            className="cursor-pointer rounded-full border border-black bg-white px-2.5 py-1 text-[11px] font-bold"
                          >
                            + Reconnect Macro
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          value={draft.adminReply}
                          onChange={(e) =>
                            setTicketDrafts((prev) => ({
                              ...prev,
                              [t.id]: { ...draft, adminReply: e.target.value },
                            }))
                          }
                          placeholder="Write reply visible to the user on /dashboard/support..."
                          className="w-full rounded-xl border-[1.5px] border-black bg-white p-2.5 text-xs font-semibold"
                        />

                        <button
                          type="button"
                          onClick={() => void handleUpdateTicket(t.id)}
                          className="cursor-pointer rounded-full border-[1.5px] border-black bg-[#55db9c] px-4 py-1.5 text-xs font-extrabold text-black"
                        >
                          Save Reply &amp; Status
                        </button>
                      </div>
                    </div>
                  );
                })}
                {tickets.length === 0 && (
                  <p className="text-xs font-semibold text-black/50">No support tickets yet.</p>
                )}
              </div>
            </div>
          )}

          {/* SECURITY */}
          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-[24px] border-[1.5px] border-black bg-[#fff0ea] p-5 shadow-[4px_5px_0_#000]">
                  <h2 className="mb-3 text-base font-black">
                    CTA URL &amp; Spam Domain Blocklist
                  </h2>
                  <div className="mb-3 flex gap-2">
                    <input
                      value={domainInput}
                      onChange={(e) => setDomainInput(e.target.value)}
                      placeholder="e.g. spam-links.xyz"
                      className="flex-1 rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddDomain()}
                      className="cursor-pointer rounded-full border-[1.5px] border-black bg-black px-4 py-2 text-xs font-extrabold text-white"
                    >
                      + Block Domain
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(security?.blockedDomains || []).map((d) => (
                      <span
                        key={d.id}
                        className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-3 py-1 font-mono text-xs font-bold"
                      >
                        {d.domain}
                        <button
                          type="button"
                          onClick={() => void handleRemoveDomain(d.id)}
                          className="cursor-pointer font-black text-[#fb4903]"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8fbff] p-5 shadow-[4px_5px_0_#000]">
                  <h2 className="mb-3 text-base font-black">
                    Meta Data Deletion / GDPR Purge Queue
                  </h2>
                  <div className="mb-3 flex gap-2">
                    <input
                      value={deletionHandleInput}
                      onChange={(e) => setDeletionHandleInput(e.target.value)}
                      placeholder="IG @handle to queue purge..."
                      className="flex-1 rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => void handleQueueDeletion()}
                      className="cursor-pointer rounded-full border-[1.5px] border-black bg-black px-4 py-2 text-xs font-extrabold text-white"
                    >
                      + Queue Request
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(security?.deletionRequests || []).map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between rounded-xl border border-black bg-white px-3 py-2 text-xs font-bold"
                      >
                        <span className="font-mono">
                          {req.requestCode} · @{req.targetHandle} ({req.status})
                        </span>
                        {req.status !== "PURGED" ? (
                          <button
                            type="button"
                            onClick={() => void handlePurgeDeletion(req.id, req.targetHandle)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black bg-[#fb4903] px-3 py-1 text-[11px] font-extrabold text-white"
                          >
                            <Trash2 className="h-3 w-3" /> Verify &amp; Purge
                          </button>
                        ) : (
                          <span className="rounded-full border border-black bg-[#55db9c] px-2.5 py-0.5 text-[10px] font-extrabold">
                            PURGED
                          </span>
                        )}
                      </div>
                    ))}
                    {(security?.deletionRequests || []).length === 0 && (
                      <p className="text-xs font-semibold text-black/50">
                        No pending Meta data deletion requests.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-3 text-base font-black">Immutable Admin Audit Log</h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-[1.5px] border-black bg-[#f4f9ff] text-[11px] font-black uppercase">
                        <th className="p-3">Time</th>
                        <th className="p-3">Admin</th>
                        <th className="p-3">Action</th>
                        <th className="p-3">Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(security?.auditLogs || []).map((log) => (
                        <tr key={log.id} className="border-b border-black/10 font-semibold">
                          <td className="p-3 font-mono text-[11px]">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="p-3">{log.adminEmail}</td>
                          <td className="p-3">
                            <span className="rounded-full border border-black bg-[#dceeff] px-2.5 py-0.5 text-[11px] font-extrabold">
                              {log.action}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px]">
                            {log.targetType}:{log.targetId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SYSTEM TOOLS */}
          {activeTab === "system" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-[24px] border-[1.5px] border-black bg-white p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-4 text-base font-black">Global Kill Switches</h2>
                <div className="space-y-3">
                  {[
                    {
                      key: "pauseOutboundDms",
                      label: "Emergency Pause All Outbound DMs",
                      desc: "Halts Meta Send API calls immediately",
                      defaultTrue: false,
                    },
                    {
                      key: "maintenanceMode",
                      label: "Dashboard Maintenance Mode",
                      desc: "Shows maintenance banner & blocks non-admin writes (503)",
                      defaultTrue: false,
                    },
                    {
                      key: "allowNewIgConnections",
                      label: "Allow New Instagram Connections",
                      desc: "Controls Meta OAuth onboarding for non-admin users",
                      defaultTrue: true,
                    },
                  ].map((sw) => {
                    const enabled = sw.defaultTrue
                      ? settings[sw.key] !== "false"
                      : settings[sw.key] === "true";
                    return (
                      <div
                        key={sw.key}
                        className="flex items-center justify-between rounded-2xl border-[1.5px] border-black bg-[#f8fbff] p-3.5"
                      >
                        <div>
                          <p className="text-xs font-extrabold">{sw.label}</p>
                          <p className="text-[11px] font-semibold text-black/60">{sw.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateSetting(
                              sw.key,
                              enabled ? "false" : "true",
                              `Toggle ${sw.label} to ${enabled ? "OFF" : "ON"}?`
                            )
                          }
                          className={`cursor-pointer rounded-full border-[1.5px] border-black px-3.5 py-1 text-xs font-extrabold ${
                            enabled
                              ? sw.defaultTrue
                                ? "bg-[#55db9c] text-black"
                                : "bg-[#fb4903] text-white"
                              : "bg-white"
                          }`}
                        >
                          {enabled ? "ON" : "OFF"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[24px] border-[1.5px] border-black bg-[#f8fbff] p-5 shadow-[4px_5px_0_#000]">
                <h2 className="mb-4 flex items-center gap-2 text-base font-black">
                  <Bell className="h-4 w-4" /> Maintenance &amp; Broadcast
                </h2>
                <button
                  type="button"
                  onClick={() => void handlePruneLocks()}
                  className="mb-4 cursor-pointer rounded-full border-[1.5px] border-black bg-[#ffd731] px-4 py-2 text-xs font-extrabold shadow-[2px_3px_0_#000]"
                >
                  Prune Old CommentReplyLock (&gt;30d)
                </button>
                <div className="space-y-2">
                  <input
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    placeholder="Broadcast announcement for user dashboards..."
                    className="w-full rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-xs font-bold"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleUpdateSetting("broadcastBanner", bannerText)}
                      className="cursor-pointer rounded-full border-[1.5px] border-black bg-black px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Publish Broadcast Banner
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBannerText("");
                        void handleUpdateSetting("broadcastBanner", "");
                      }}
                      className="cursor-pointer rounded-full border-[1.5px] border-black bg-white px-4 py-2 text-xs font-extrabold text-black"
                    >
                      Clear Banner
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed right-6 bottom-5 z-50 rounded-full border-[1.5px] border-black bg-black px-4 py-2.5 text-xs font-extrabold text-white shadow-[4px_4px_0_#ffd731]">
          {toast}
        </div>
      )}
    </div>
  );
}
