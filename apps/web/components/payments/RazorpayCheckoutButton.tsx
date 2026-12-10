"use client";

import { useUser } from "@clerk/nextjs";
import { CreditCard, Loader2 } from "lucide-react";
import { useState } from "react";
import { ApiError, useApiClient } from "../../lib/api";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
    code?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface RazorpayCheckoutButtonProps {
  amountPaise?: number;
  label?: string;
  disabled?: boolean;
  onSuccess?: (message: string) => void | Promise<void>;
  onError?: (message: string) => void;
  className?: string;
}

export function RazorpayCheckoutButton({
  amountPaise = 5000,
  label = "Pay ₹50 · Upgrade to Creator Pro",
  disabled = false,
  onSuccess,
  onError,
  className = "",
}: RazorpayCheckoutButtonProps) {
  const { user } = useUser();
  const { createRazorpayOrder, verifyRazorpayPayment } = useApiClient();
  const [busy, setBusy] = useState(false);

  const handlePay = async () => {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
    if (!keyId) {
      onError?.("Razorpay key is not configured (missing NEXT_PUBLIC_RAZORPAY_KEY_ID).");
      return;
    }

    try {
      setBusy(true);

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        onError?.("Could not load Razorpay checkout script. Check your internet connection.");
        setBusy(false);
        return;
      }

      const order = await createRazorpayOrder({
        amount: amountPaise,
        currency: "INR",
      });

      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.order_id,
        name: "Reachwave",
        description: "Creator Pro — Connect up to 5 Instagram Accounts",
        prefill: {
          name: user?.fullName || user?.firstName || "",
          email: user?.primaryEmailAddress?.emailAddress || "",
        },
        theme: {
          color: "#000000",
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            onError?.("Payment cancelled before completion.");
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verification = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await onSuccess?.(
              verification.message || "Payment verified! Creator Pro is now active."
            );
          } catch (verifyErr) {
            onError?.(
              verifyErr instanceof ApiError
                ? verifyErr.message
                : "Payment verification failed. Please contact support."
            );
          } finally {
            setBusy(false);
          }
        },
      });

      rzp.on("payment.failed", (failure: RazorpayFailureResponse) => {
        setBusy(false);
        onError?.(
          failure.error?.description ||
            failure.error?.reason ||
            "Payment failed. Please try again."
        );
      });

      rzp.open();
    } catch (err) {
      setBusy(false);
      onError?.(
        err instanceof ApiError ? err.message : "Could not initialize Razorpay checkout."
      );
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handlePay()}
      disabled={disabled || busy}
      className={
        className ||
        "inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-black bg-[#ffd731] px-5 py-2.5 text-sm font-extrabold text-black shadow-[3px_4px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
      }
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <CreditCard className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{busy ? "Opening Checkout..." : label}</span>
    </button>
  );
}
