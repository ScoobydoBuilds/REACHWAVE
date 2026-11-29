"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useUser } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "../../components/CubeFlipLabel";
import { useApiClient, type InstagramAccount, ApiError } from "../../lib/api";

function DashboardContent() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { getConnectedAccounts, getConnectUrl, disconnectAccount } = useApiClient();
  const searchParams = useSearchParams();

  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getConnectedAccounts();
      setAccounts(data);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to load connected accounts";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [getConnectedAccounts]);

  useEffect(() => {
    if (searchParams.get("connected") === "true") {
      setSuccessMessage("Instagram account connected successfully!");
    }
  }, [searchParams]);

  useEffect(() => {
    if (isUserLoaded && user) {
      loadAccounts();
    }
  }, [isUserLoaded, user, loadAccounts]);

  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      setError(null);
      const authUrl = await getConnectUrl();
      if (authUrl) {
        window.location.href = authUrl;
      }
    } catch (err) {
      setIsConnecting(false);
      const message = err instanceof ApiError ? err.message : "Failed to initiate Instagram connection";
      setError(message);
    }
  };

  const handleDisconnect = async (accountId: string) => {
    if (!confirm("Are you sure you want to disconnect this Instagram account?")) {
      return;
    }

    try {
      setDisconnectingId(accountId);
      setError(null);
      await disconnectAccount(accountId);
      await loadAccounts();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to disconnect account";
      setError(message);
    } finally {
      setDisconnectingId(null);
    }
  };

  if (!isUserLoaded) {
    return <div style={{ padding: "2rem" }}>Loading user session...</div>;
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "2rem 1rem", fontFamily: "inherit" }}>
      <header style={{ marginBottom: "2rem", borderBottom: "1px solid #e5e7eb", paddingBottom: "1rem" }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 700, margin: 0 }}>Dashboard</h1>
        <p style={{ color: "#6b7280", marginTop: "0.25rem" }}>
          Welcome back, {user?.firstName || user?.emailAddresses[0]?.emailAddress || "User"}
        </p>
      </header>

      {successMessage && (
        <div
          style={{
            backgroundColor: "#ecfdf5",
            border: "1px solid #10b981",
            color: "#065f46",
            padding: "0.75rem 1rem",
            borderRadius: "0.375rem",
            marginBottom: "1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage(null)}
            className={CUBE_TRIGGER_CLASS}
            style={{ background: "none", border: "none", color: "#065f46", cursor: "pointer", fontWeight: 700 }}
          >
            <CubeFlipLabel label="✕" />
          </button>
        </div>
      )}

      {error && (
        <div
          style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #ef4444",
            color: "#991b1b",
            padding: "0.75rem 1rem",
            borderRadius: "0.375rem",
            marginBottom: "1.5rem",
          }}
        >
          <strong>Error:</strong> {error}
          <div style={{ marginTop: "0.5rem" }}>
            <button
              onClick={loadAccounts}
              className={CUBE_TRIGGER_CLASS}
              style={{
                backgroundColor: "#ef4444",
                color: "white",
                border: "none",
                padding: "0.25rem 0.5rem",
                borderRadius: "0.25rem",
                cursor: "pointer",
                fontSize: "0.875rem",
              }}
            >
              <CubeFlipLabel label="Retry" />
            </button>
          </div>
        </div>
      )}

      <section
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, margin: 0 }}>Instagram Connection</h2>
            <p style={{ color: "#6b7280", fontSize: "0.875rem", margin: "0.25rem 0 0 0" }}>
              Connect your Instagram Professional (Business or Creator) account for comment automation.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: "2rem 0", textAlign: "center", color: "#6b7280" }}>
            Loading connected accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div style={{ padding: "2rem 0", textAlign: "center" }}>
            <p style={{ color: "#4b5563", marginBottom: "1rem" }}>No Instagram account connected yet.</p>
            <button
              onClick={handleConnect}
              disabled={isConnecting}
              className={CUBE_TRIGGER_CLASS}
              style={{
                backgroundColor: "#e1306c",
                color: "#ffffff",
                border: "none",
                borderRadius: "0.375rem",
                padding: "0.625rem 1.25rem",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: isConnecting ? "not-allowed" : "pointer",
                opacity: isConnecting ? 0.7 : 1,
              }}
            >
              <CubeFlipLabel
                label={isConnecting ? "Connecting to Meta..." : "Connect Instagram"}
              />
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {accounts.map((account) => (
              <div
                key={account.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "0.375rem",
                  padding: "1rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  {account.profilePictureUrl ? (
                    <img
                      src={account.profilePictureUrl}
                      alt={account.username}
                      style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "50%",
                        backgroundColor: "#f3f4f6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                        color: "#4b5563",
                      }}
                    >
                      @
                    </div>
                  )}
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ fontWeight: 600, fontSize: "1rem" }}>@{account.username}</span>
                      <span
                        style={{
                          backgroundColor: account.isActive ? "#ecfdf5" : "#fef2f2",
                          color: account.isActive ? "#065f46" : "#991b1b",
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          padding: "0.125rem 0.5rem",
                          borderRadius: "9999px",
                        }}
                      >
                        {account.isActive ? "Connected" : "Inactive"}
                      </span>
                    </div>
                    <div style={{ color: "#6b7280", fontSize: "0.75rem", marginTop: "0.25rem" }}>
                      Instagram ID: {account.instagramId} • Connected: {new Date(account.createdAt).toLocaleDateString()}
                      {account.tokenExpiresAt && (
                        <span> • Token expires: {new Date(account.tokenExpiresAt).toLocaleDateString()}</span>
                      )}
                      {account.webhookSubscribed ? (
                        <span style={{ color: "#065f46", fontWeight: 600 }}> • Webhooks Active</span>
                      ) : (
                        <span style={{ color: "#b45309", fontWeight: 600 }}> • Webhook Setup Pending</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    onClick={handleConnect}
                    disabled={isConnecting}
                    className={CUBE_TRIGGER_CLASS}
                    style={{
                      backgroundColor: "transparent",
                      border: "1px solid #d1d5db",
                      borderRadius: "0.25rem",
                      padding: "0.375rem 0.75rem",
                      fontSize: "0.8125rem",
                      cursor: "pointer",
                      color: "#374151",
                    }}
                  >
                    <CubeFlipLabel label="Reconnect" />
                  </button>
                  <button
                    onClick={() => handleDisconnect(account.id)}
                    disabled={disconnectingId === account.id}
                    className={CUBE_TRIGGER_CLASS}
                    style={{
                      backgroundColor: "transparent",
                      border: "1px solid #fca5a5",
                      borderRadius: "0.25rem",
                      padding: "0.375rem 0.75rem",
                      fontSize: "0.8125rem",
                      cursor: disconnectingId === account.id ? "not-allowed" : "pointer",
                      color: "#dc2626",
                    }}
                  >
                    <CubeFlipLabel
                      label={disconnectingId === account.id ? "Disconnecting..." : "Disconnect"}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div style={{ padding: "2rem" }}>Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
