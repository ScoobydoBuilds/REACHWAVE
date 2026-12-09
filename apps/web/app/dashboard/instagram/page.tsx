"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Webhook,
} from "lucide-react";
import { useState } from "react";
import { InstagramMark } from "../../../components/ReachwaveVisuals";
import { ConfirmDialog } from "../../../components/dashboard/ConfirmDialog";
import { useDashboardData } from "../../../components/dashboard/DashboardDataContext";
import { ApiError, type InstagramAccount } from "../../../lib/api";

export default function InstagramAccountPage() {
  const {
    accounts,
    planTier,
    accountLimit,
    allowNewIgConnections,
    maintenanceMode,
    isLoading,
    connectInstagram,
    reconnectInstagram,
    refreshAccountToken,
    retryWebhookSetup,
    disconnectInstagramAccount,
    isConnectingInstagram,
  } = useDashboardData();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [accountToDisconnect, setAccountToDisconnect] = useState<InstagramAccount | null>(
    null,
  );
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [showUpgradeNotice, setShowUpgradeNotice] = useState(false);

  // Dynamically enforced from User.planTier: STARTER = 1, PRO = 5
  const isAtPlanLimit = !isLoading && accounts.length >= accountLimit;
  const connectionsPaused = maintenanceMode || !allowNewIgConnections;

  const runAccountAction = async (
    accountId: string,
    fn: (id: string) => Promise<unknown>,
  ) => {
    try {
      setBusyId(accountId);
      setActionError(null);
      await fn(accountId);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Failed to complete Instagram action";
      setActionError(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!accountToDisconnect) return;
    try {
      setIsDisconnecting(true);
      setActionError(null);
      await disconnectInstagramAccount(accountToDisconnect.id);
      setAccountToDisconnect(null);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Failed to disconnect Instagram account";
      setActionError(msg);
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-black bg-[#ffd731] px-3 py-0.5 text-[11px] font-extrabold text-black uppercase">
            <span>
              {planTier === "PRO" ? "Creator Pro" : "Creator Starter"} · {accounts.length} /{" "}
              {accountLimit} {accountLimit === 1 ? "Account" : "Accounts"}
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-black">
            Instagram Professional Connection
          </h2>
          <p className="mt-1 max-w-[560px] text-sm text-black/60">
            Authorize Instagram Creator or Business accounts directly through Meta
            Unified Login — no Facebook Page required.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isAtPlanLimit) {
              setShowUpgradeNotice(true);
              return;
            }
            connectInstagram();
          }}
          disabled={isConnectingInstagram || connectionsPaused}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
        >
          {isAtPlanLimit ? (
            <Sparkles className="h-4 w-4 text-[#ffd731]" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          {connectionsPaused
            ? "Connections Paused"
            : isConnectingInstagram
              ? "Connecting to Meta..."
              : accounts.length === 0
                ? "Connect Instagram"
                : isAtPlanLimit
                  ? planTier === "PRO"
                    ? `Pro Cap Reached (${accountLimit}/${accountLimit})`
                    : "Upgrade to ₹50 Plan"
                  : "Connect Another"}
        </button>
      </div>

      {(isAtPlanLimit || showUpgradeNotice) && (
        <div className="flex flex-col justify-between gap-3 rounded-[22px] border-[1.5px] border-black bg-[#fff8dc] px-5 py-4 shadow-[4px_4px_0_#000] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black bg-[#ffd731] text-black">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-black">
                {planTier === "PRO"
                  ? `Creator Pro Limit Reached (${accounts.length} / ${accountLimit} Instagram Accounts)`
                  : `Starter Plan Limit Reached (${accounts.length} / ${accountLimit} Instagram Account)`}
              </p>
              <p className="mt-0.5 text-xs font-medium text-black/75">
                {planTier === "PRO"
                  ? "Disconnect an existing handle if you need to replace it with another account."
                  : "Upgrade to Creator Pro (₹50) or redeem a promo code on the Pricing page to connect up to 5 accounts."}
              </p>
            </div>
          </div>
          {planTier !== "PRO" && (
            <Link
              href="/dashboard/pricing"
              className="inline-flex shrink-0 items-center rounded-full border border-black bg-white px-3.5 py-1.5 text-xs font-extrabold text-black hover:bg-[#ffd731]"
            >
              Go to Pricing →
            </Link>
          )}
        </div>
      )}

      {actionError && (
        <div className="rounded-2xl border border-[#fb4903]/40 bg-[#fff3ef] px-4 py-3 text-sm font-medium text-[#b83200]">
          {actionError}
        </div>
      )}

      {/* Account List or Empty State */}
      {isLoading ? (
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-[26px] border border-black/10 bg-white" />
        </div>
      ) : accounts.length === 0 ? (
        <section className="rounded-[26px] border border-dashed border-black/20 bg-white p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#dceeff] text-black">
            <InstagramMark className="h-7 w-7" />
          </span>
          <h3 className="mt-4 text-lg font-extrabold text-black">
            No Instagram account connected
          </h3>
          <p className="mx-auto mt-1.5 max-w-[460px] text-sm text-black/60">
            Connect your Instagram Professional account to subscribe to real-time comment
            webhooks and send private DM replies automatically.
          </p>
          <button
            type="button"
            onClick={connectInstagram}
            disabled={isConnectingInstagram}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-black/85 disabled:opacity-60"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {isConnectingInstagram ? "Redirecting to Meta..." : "Connect Instagram Account"}
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {accounts.map((account) => {
            const busy = busyId === account.id;
            return (
              <section
                key={account.id}
                className="rounded-[26px] border border-black/10 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  {/* Profile Info */}
                  <div className="flex items-start gap-4">
                    {account.profilePictureUrl ? (
                      <img
                        src={account.profilePictureUrl}
                        alt={account.username}
                        className="h-14 w-14 shrink-0 rounded-full border border-black/15 object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-black/15 bg-[#dceeff] text-lg font-extrabold text-black">
                        @
                      </span>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold text-black">
                          @{account.username}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            account.isActive
                              ? "bg-[#e7faef] text-[#065f46]"
                              : "bg-[#fef2f2] text-[#991b1b]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {account.isActive ? "Active" : "Inactive"}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            account.webhookSubscribed
                              ? "bg-[#dceeff] text-[#114499]"
                              : "bg-[#fff8dc] text-[#9a6b00]"
                          }`}
                        >
                          <Webhook className="h-3 w-3" aria-hidden="true" />
                          {account.webhookSubscribed
                            ? "Webhooks Active"
                            : "Webhook Setup Pending"}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-black/55">
                        <span>Instagram ID: {account.instagramId}</span>
                        <span>
                          Connected: {new Date(account.createdAt).toLocaleDateString()}
                        </span>
                        {account.tokenExpiresAt && (
                          <span>
                            Token expires:{" "}
                            {new Date(account.tokenExpiresAt).toLocaleDateString()}
                          </span>
                        )}
                        <span>
                          Rules linked: {account._count?.automationRules ?? 0}
                        </span>
                      </div>

                      {account.webhookSetupError && !account.webhookSubscribed && (
                        <div className="mt-2 inline-flex items-start gap-2 rounded-xl border border-[#f59e0b]/40 bg-[#fffbeb] px-3 py-2 text-xs text-[#92400e]">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{account.webhookSetupError}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Account Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!account.webhookSubscribed && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAccountAction(account.id, retryWebhookSetup)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 py-2 text-xs font-bold text-white hover:bg-black/85 disabled:opacity-60"
                      >
                        <Webhook className="h-3.5 w-3.5" aria-hidden="true" />
                        {busy ? "Retrying..." : "Retry Webhooks"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAccountAction(account.id, refreshAccountToken)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#dceeff] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      Verify Token
                    </button>

                    <button
                      type="button"
                      disabled={busy || isConnectingInstagram}
                      onClick={() => runAccountAction(account.id, reconnectInstagram)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#dceeff] disabled:opacity-60"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Reconnect
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setAccountToDisconnect(account)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fca5a5] bg-white px-4 py-2 text-xs font-bold text-[#dc2626] hover:bg-[#fef2f2] disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Disconnect
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Security & Meta Info */}
      <section className="flex items-start gap-3.5 rounded-[22px] border border-black/10 bg-[#eef5ff] p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#175fd9] shadow-xs">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="text-xs leading-relaxed text-black/75">
          <p className="font-bold text-black">Official Meta Graph Integration</p>
          <p className="mt-0.5">
            OAuth access tokens are encrypted with AES-256-GCM at rest on the backend
            and are never returned to the browser. Disconnecting an account removes its
            stored token and linked automation rules.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={accountToDisconnect !== null}
        title="Disconnect Instagram Account"
        description={
          accountToDisconnect
            ? `Disconnect @${accountToDisconnect.username}? This revokes Reachwave's access to this account and removes any linked automation rules.`
            : ""
        }
        confirmLabel="Disconnect Account"
        isLoading={isDisconnecting}
        onCancel={() => setAccountToDisconnect(null)}
        onConfirm={handleConfirmDisconnect}
      />
    </div>
  );
}
