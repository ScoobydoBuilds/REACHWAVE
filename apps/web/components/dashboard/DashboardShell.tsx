"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useClerk, useUser } from "@clerk/nextjs";
import {
  Activity,
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Workflow,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { InstagramMark, ReachwaveLogoMark, StickerApiAlert } from "../ReachwaveVisuals";
import { AutomationModal } from "./AutomationModal";
import { useDashboardData } from "./DashboardDataContext";

interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    description: "Automation summary & Instagram health",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/automations",
    label: "Automations",
    description: "Manage keyword & post reply rules",
    icon: Workflow,
  },
  {
    href: "/dashboard/activity",
    label: "Activity",
    description: "Comment detection & DM delivery logs",
    icon: Activity,
  },
  {
    href: "/dashboard/instagram",
    label: "Instagram Account",
    description: "OAuth connection & webhook status",
    icon: InstagramMark,
  },
  {
    href: "/dashboard/pricing",
    label: "Pricing",
    description: "Plans & account limits",
    icon: IndianRupee,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    description: "Account & workspace preferences",
    icon: Settings,
  },
  {
    href: "/dashboard/support",
    label: "Help / Support",
    description: "Setup checklist & diagnostics",
    icon: HelpCircle,
  },
];

interface DerivedNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  tone: "warning" | "info";
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoaded: isUserLoaded } = useUser();
  const { signOut } = useClerk();
  const {
    accounts,
    automations,
    planTier,
    accountLimit,
    maintenanceMode,
    broadcastBanner,
    isAccountSuspended,
    isLoading,
    isRefreshing,
    refreshAll,
    connectInstagram,
    isConnectingInstagram,
    openCreateModal,
    openEditModal,
    errorDetails,
    clearError,
    successBanner,
    clearSuccessBanner,
  } = useDashboardData();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [igMenuOpen, setIgMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut({ redirectUrl: "/" });
    } catch {
      setIsSigningOut(false);
    }
  };

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);
  const igWrapRef = useRef<HTMLDivElement>(null);

  const activeNav = useMemo(() => {
    if (pathname === "/dashboard") return NAV_ITEMS[0]!;
    return (
      NAV_ITEMS.slice(1).find((item) => pathname.startsWith(item.href)) ??
      NAV_ITEMS[0]!
    );
  }, [pathname]);

  const primaryAccount = accounts[0] ?? null;

  // Real notifications derived strictly from actual account/rule state
  const notifications = useMemo<DerivedNotification[]>(() => {
    if (isLoading) return [];
    const list: DerivedNotification[] = [];

    if (accounts.length === 0) {
      list.push({
        id: "no-ig",
        title: "Connect Instagram Professional account",
        detail: "Link an Instagram Creator or Business account to activate DM automation.",
        href: "/dashboard/instagram",
        tone: "info",
      });
    } else {
      for (const acc of accounts) {
        if (!acc.webhookSubscribed) {
          list.push({
            id: `wh-${acc.id}`,
            title: `Webhook setup pending for @${acc.username}`,
            detail:
              acc.webhookSetupError ||
              "Retry account-level webhook subscription so comments reach Reachwave.",
            href: "/dashboard/instagram",
            tone: "warning",
          });
        }
        if (!acc.isActive) {
          list.push({
            id: `inactive-${acc.id}`,
            title: `@${acc.username} connection is inactive`,
            detail: "Reconnect or verify your Meta token to resume automation.",
            href: "/dashboard/instagram",
            tone: "warning",
          });
        }
      }
      if (automations.length === 0) {
        list.push({
          id: "no-rules",
          title: "Create your first automation rule",
          detail: "Add keyword triggers so matching Instagram comments receive instant DMs.",
          href: "/dashboard/automations",
          tone: "info",
        });
      }
    }

    return list;
  }, [accounts, automations.length, isLoading]);

  const quickResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matchingPages = q
      ? NAV_ITEMS.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q),
        )
      : NAV_ITEMS;

    const matchingRules = q
      ? automations
          .filter(
            (rule) =>
              rule.name.toLowerCase().includes(q) ||
              rule.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
              rule.instagramAccount?.username.toLowerCase().includes(q),
          )
          .slice(0, 4)
      : [];

    return { matchingPages, matchingRules };
  }, [automations, searchTerm]);

  useEffect(() => {
    setMobileNavOpen(false);
    setNotifOpen(false);
    setIgMenuOpen(false);
    setSearchFocused(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (igWrapRef.current && !igWrapRef.current.contains(target)) {
        setIgMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setNotifOpen(false);
        setIgMenuOpen(false);
        setSearchFocused(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const userDisplayName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "Creator";
  const userEmail = user?.primaryEmailAddress?.emailAddress || "";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pb-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <ReachwaveLogoMark size={34} />
            <span className="inline-flex h-8 items-center rounded-full border border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] text-black uppercase">
              REACHWAVE
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="cursor-pointer rounded-full p-1.5 text-black/60 hover:bg-black/5 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Dashboard Navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            const showCount = item.href === "/dashboard/automations" && automations.length > 0;
            const showIgDot = item.href === "/dashboard/instagram";

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border border-black bg-[#dceeff] text-black shadow-[0_2px_0_#000]"
                    : "border border-transparent text-black/70 hover:bg-[#f2f7ff] hover:text-black"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-black" : "text-black/55"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>

                {showCount && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? "bg-black text-white" : "bg-[#edf4ff] text-black/75"
                    }`}
                  >
                    {automations.length}
                  </span>
                )}

                {showIgDot && (
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-black/40 ${
                      accounts.length === 0
                        ? "bg-black/15"
                        : accounts.every((a) => a.isActive && a.webhookSubscribed)
                          ? "bg-[#55db9c]"
                          : "bg-[#ffd731]"
                    }`}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Quick Create CTA */}
        <div className="mt-6 rounded-2xl border border-black/10 bg-[#f4f9ff] p-3.5">
          <p className="text-xs font-bold text-black">Instant Comment Rules</p>
          <p className="mt-1 text-[11px] leading-relaxed text-black/60">
            Automate DM links whenever someone comments your keyword.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-black/85"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Automation
          </button>
        </div>
      </div>

      {/* Bottom User Profile & Sign Out */}
      <div className="mt-6 space-y-2 border-t border-black/10 pt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-[#f9fbff] px-3 py-2.5">
          <div className="shrink-0">
            <UserButton />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-black">
              {isUserLoaded ? userDisplayName : "Loading..."}
            </p>
            <p className="truncate text-[11px] font-medium text-black/55">
              {isUserLoaded ? userEmail : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-black/15 bg-white px-3 py-2 text-xs font-bold text-black/75 transition-colors hover:border-[#fca5a5] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {isSigningOut ? "Signing out..." : "Log out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f8ff] text-black">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px] lg:border-r lg:border-black/10 lg:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full w-[278px] max-w-[85vw] border-r border-black/15 bg-white shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 border-b border-black/10 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
            {/* Page Title & Mobile Menu Button */}
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/15 bg-white text-black transition-colors hover:bg-[#dceeff] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-black sm:text-xl">
                  {activeNav.label}
                </h1>
                <p className="hidden truncate text-xs font-medium text-black/55 sm:block">
                  {activeNav.description}
                </p>
              </div>
            </div>

            {/* Search, Refresh, Notifications & IG Account Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Quick Search / Jump Box */}
              <div ref={searchWrapRef} className="relative hidden md:block">
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3 h-4 w-4 text-black/45"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Jump or search automations..."
                    aria-label="Search automations or pages"
                    className="h-10 w-[230px] rounded-full border border-black/15 bg-[#f7faff] pr-3.5 pl-9 text-xs font-medium text-black placeholder:text-black/45 focus:w-[270px] focus:border-[#4da2ff] focus:bg-white focus:outline-none transition-all"
                  />
                </div>

                {searchFocused && (
                  <div className="absolute right-0 mt-2 w-[310px] overflow-hidden rounded-2xl border border-black/15 bg-white p-2 shadow-xl">
                    {quickResults.matchingPages.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-black/45 uppercase">
                          Pages
                        </p>
                        {quickResults.matchingPages.map((item) => (
                          <button
                            key={item.href}
                            type="button"
                            onClick={() => {
                              router.push(item.href);
                              setSearchFocused(false);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-black hover:bg-[#dceeff]"
                          >
                            <span>{item.label}</span>
                            <span className="text-[11px] font-normal text-black/50">
                              Go &rarr;
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {quickResults.matchingRules.length > 0 && (
                      <div className="mt-1 border-t border-black/10 pt-1">
                        <p className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-black/45 uppercase">
                          Matching Automations
                        </p>
                        {quickResults.matchingRules.map((rule) => (
                          <button
                            key={rule.id}
                            type="button"
                            onClick={() => {
                              openEditModal(rule);
                              setSearchFocused(false);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs hover:bg-[#f2f7ff]"
                          >
                            <span className="truncate font-semibold text-black">
                              {rule.name}
                            </span>
                            <span
                              className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                rule.isActive
                                  ? "bg-[#55db9c]/35 text-[#065f46]"
                                  : "bg-black/10 text-black/60"
                              }`}
                            >
                              {rule.isActive ? "Active" : "Paused"}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {quickResults.matchingPages.length === 0 &&
                      quickResults.matchingRules.length === 0 && (
                        <p className="px-3 py-4 text-center text-xs text-black/55">
                          No matching pages or rules for &ldquo;{searchTerm}&rdquo;.
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Manual Data Refresh */}
              <button
                type="button"
                onClick={refreshAll}
                disabled={isRefreshing || isLoading}
                title="Refresh dashboard data"
                aria-label="Refresh dashboard data"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-black/70 transition-colors hover:bg-[#dceeff] hover:text-black disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>

              {/* Notifications Dropdown */}
              <div ref={notifWrapRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-black transition-colors hover:bg-[#dceeff]"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border border-white bg-[#fb4903]" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[310px] rounded-2xl border border-black/15 bg-white p-3 shadow-xl sm:w-[340px]">
                    <div className="flex items-center justify-between border-b border-black/10 pb-2">
                      <span className="text-xs font-extrabold tracking-wide uppercase text-black">
                        Notifications
                      </span>
                      <span className="rounded-full bg-[#edf4ff] px-2 py-0.5 text-[10px] font-bold text-black/70">
                        {notifications.length}
                      </span>
                    </div>

                    {notifications.length === 0 ? (
                      <div className="flex flex-col items-center py-6 text-center">
                        <CheckCircle2 className="h-6 w-6 text-[#0e8a4e]" aria-hidden="true" />
                        <p className="mt-2 text-xs font-bold text-black">All systems healthy</p>
                        <p className="mt-0.5 text-[11px] text-black/55">
                          No connection or webhook issues detected.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {notifications.map((note) => (
                          <Link
                            key={note.id}
                            href={note.href}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl border border-black/10 bg-[#f8fbff] p-2.5 transition-colors hover:bg-[#dceeff]/60"
                          >
                            <div className="flex items-start gap-2">
                              <AlertCircle
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  note.tone === "warning" ? "text-[#d9480f]" : "text-[#175fd9]"
                                }`}
                                aria-hidden="true"
                              />
                              <div>
                                <p className="text-xs font-bold text-black">{note.title}</p>
                                <p className="mt-0.5 text-[11px] leading-snug text-black/65">
                                  {note.detail}
                                </p>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Connected Instagram Account / Profile Menu */}
              <div ref={igWrapRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIgMenuOpen((prev) => !prev)}
                  aria-expanded={igMenuOpen}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-white pr-3 pl-1.5 text-xs font-bold text-black transition-colors hover:bg-[#dceeff]"
                >
                  {primaryAccount?.profilePictureUrl ? (
                    <img
                      src={primaryAccount.profilePictureUrl}
                      alt={primaryAccount.username}
                      className="h-7 w-7 rounded-full border border-black/15 object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15 bg-[#dceeff] text-black">
                      <InstagramMark className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {primaryAccount ? `@${primaryAccount.username}` : "Connect IG"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-black/55" aria-hidden="true" />
                </button>

                {igMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[270px] rounded-2xl border border-black/15 bg-white p-3 shadow-xl">
                    <div className="border-b border-black/10 pb-2.5">
                      <p className="text-[10px] font-bold tracking-wider text-black/45 uppercase">
                        Instagram Accounts
                      </p>
                      {accounts.length === 0 ? (
                        <p className="mt-1.5 text-xs text-black/65">
                          No Instagram Professional account linked yet.
                        </p>
                      ) : (
                        <div className="mt-2 space-y-1.5">
                          {accounts.map((acc) => (
                            <div
                              key={acc.id}
                              className="flex items-center justify-between rounded-xl bg-[#f7faff] px-2.5 py-2"
                            >
                              <span className="truncate text-xs font-bold text-black">
                                @{acc.username}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  acc.isActive && acc.webhookSubscribed
                                    ? "bg-[#55db9c]/40 text-[#065f46]"
                                    : "bg-[#ffd731]/65 text-black"
                                }`}
                              >
                                {acc.webhookSubscribed ? "Live" : "Pending"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIgMenuOpen(false);
                          router.push("/dashboard/instagram");
                        }}
                        className="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-semibold text-black hover:bg-[#dceeff]"
                      >
                        Manage Instagram Account
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIgMenuOpen(false);
                          if (accounts.length >= accountLimit) {
                            router.push("/dashboard/pricing");
                            return;
                          }
                          connectInstagram();
                        }}
                        disabled={isConnectingInstagram || maintenanceMode}
                        className="w-full cursor-pointer rounded-xl bg-black px-3 py-2 text-center text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
                      >
                        {isConnectingInstagram
                          ? "Redirecting to Meta..."
                          : accounts.length === 0
                            ? "Connect Instagram"
                            : accounts.length >= accountLimit
                              ? planTier === "PRO"
                                ? `Pro Limit (${accountLimit}/${accountLimit})`
                                : "Upgrade to Pro (₹50)"
                              : "Connect Another"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Admin Broadcast Announcement Banner */}
        {broadcastBanner && (
          <div className="border-b-[1.5px] border-black bg-[#ffd731] px-4 py-2.5 text-center text-xs font-extrabold text-black sm:px-6">
            📢 {broadcastBanner}
          </div>
        )}

        {/* Page Content Area */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {maintenanceMode && (
            <div className="mb-5 rounded-[24px] border-[1.5px] border-black bg-[#fff8dc] p-5 shadow-[4px_4px_0_#000]">
              <p className="text-sm font-extrabold text-black">
                Scheduled Platform Maintenance Active
              </p>
              <p className="mt-1 text-xs font-semibold text-black/75">
                Read-only viewing is available while Reachwave performs scheduled maintenance. Rule edits and new account connections will resume shortly.
              </p>
            </div>
          )}

          {isAccountSuspended ? (
            <div className="rounded-[26px] border-[1.5px] border-black bg-[#fff0ea] p-7 shadow-[5px_5px_0_#000]">
              <span className="inline-block rounded-full border border-black bg-[#fb4903] px-3 py-0.5 text-[11px] font-extrabold text-white uppercase">
                Account Suspended
              </span>
              <h2 className="mt-3 text-xl font-black text-black">
                Your Reachwave workspace has been suspended
              </h2>
              <p className="mt-2 max-w-[580px] text-sm font-semibold text-black/75">
                Automated Instagram DMs and API access are currently paused for this account. If you believe this is an error, please contact Reachwave support.
              </p>
            </div>
          ) : (
            <>
          {successBanner && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#10b981]/50 bg-[#ecfdf5] px-4 py-3 text-sm font-medium text-[#065f46]">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {successBanner}
              </span>
              <button
                type="button"
                onClick={clearSuccessBanner}
                aria-label="Dismiss notification"
                className="cursor-pointer rounded-full p-1 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {errorDetails && (
            <div
              role="alert"
              className={`mb-5 flex flex-col justify-between gap-4 rounded-[24px] border p-4 shadow-xs animate-[reachwave-card-enter_0.28s_cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none sm:flex-row sm:items-center sm:p-5 ${
                errorDetails.kind === "server" || errorDetails.kind === "unreachable"
                  ? "border-[#fb4903]/45 bg-gradient-to-r from-[#fff3ef] via-white to-[#fff9f7]"
                  : errorDetails.kind === "not_found"
                    ? "border-black/20 bg-gradient-to-r from-[#f6efff] via-white to-[#f6faff]"
                    : "border-black/20 bg-gradient-to-r from-[#fff9db] via-white to-[#f6faff]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-4">
                <StickerApiAlert
                  code={errorDetails.badge}
                  kind={errorDetails.kind}
                  className="shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-black px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      {errorDetails.statusCode
                        ? `HTTP ${errorDetails.statusCode}`
                        : errorDetails.kind === "unreachable"
                          ? "API Offline"
                          : "Network"}
                    </span>
                    {errorDetails.healthStatus && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          errorDetails.healthStatus === "up"
                            ? "border-[#10b981]/35 bg-[#ecfdf5] text-[#065f46]"
                            : "border-[#fb4903]/35 bg-[#fff3ef] text-[#b83200]"
                        }`}
                      >
                        /health: {errorDetails.healthStatus === "up" ? "OK" : "Failed"}
                      </span>
                    )}
                    <h3 className="text-sm font-extrabold text-black">
                      {errorDetails.title}
                    </h3>
                  </div>
                  <p className="text-sm font-semibold text-black/80">
                    {errorDetails.message}
                  </p>
                  <p className="text-xs leading-relaxed text-black/60">
                    {errorDetails.hint}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={refreshAll}
                  disabled={isRefreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {isRefreshing ? "Retrying..." : "Retry"}
                </button>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss error"
                  className="cursor-pointer rounded-full border border-black/15 bg-white p-2 text-black/65 transition-colors hover:bg-black/5 hover:text-black"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {children}
            </>
          )}
        </main>
      </div>

      {/* Global Create/Edit Automation Modal */}
      <AutomationModal />
    </div>
  );
}
