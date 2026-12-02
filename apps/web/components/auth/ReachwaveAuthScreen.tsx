"use client";

import { useSignIn, useSignUp } from "@clerk/nextjs";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Gauge, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "../CubeFlipLabel";
import { ReachwaveLogoMark } from "../ReachwaveVisuals";

export interface ReachwaveAuthScreenProps {
  mode: "sign-in" | "sign-up";
}

function getSafeRedirectUrl(raw: string | null): string {
  if (!raw) return "/dashboard";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/dashboard";
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.89c2.28-2.1 3.53-5.2 3.53-8.88z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.89-3.01c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.28A7.2 7.2 0 0 1 4.92 12c0-.79.14-1.56.38-2.28V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.02-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.02 3.1c.94-2.84 3.58-4.95 6.7-4.95z"
      />
    </svg>
  );
}

/**
 * Animated die-cut Keyword -> Wave -> DM flow sticker illustration tailored for
 * Reachwave's split-screen auth showcase (zero phone mockup).
 */
function AuthAutomationSticker({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div
      className="relative mx-auto flex h-[220px] w-[300px] items-center justify-center select-none sm:h-[245px] sm:w-[340px]"
      aria-hidden="true"
    >
      {/* Flowing Dashed Signal Curve */}
      <svg
        className="pointer-events-none absolute h-[126px] w-[248px] sm:h-[140px] sm:w-[274px]"
        viewBox="0 0 240 120"
        fill="none"
      >
        <motion.path
          d="M22 24 C86 24, 100 60, 120 60 C142 60, 158 94, 214 94"
          stroke="#175fd9"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="8 6"
          animate={reducedMotion ? undefined : { strokeDashoffset: [0, -28] }}
          transition={{ duration: 1.15, repeat: Infinity, ease: "linear" }}
        />
      </svg>

      {/* Top-Left Keyword Trigger Sticker */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: [0, -7, 0], rotate: [-6, -3.5, -6] }
        }
        transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-6 left-2 z-20 rounded-[14px] border-2 border-black bg-[#ffd731] px-3.5 py-2 text-[11px] font-black tracking-[0.05em] text-black uppercase shadow-[4px_4px_0_#000] sm:top-7 sm:left-3 sm:text-[12px]"
      >
        #LINK COMMENT
      </motion.div>

      {/* Center Pulsing Reachwave Hub */}
      <motion.div
        animate={reducedMotion ? undefined : { scale: [1, 1.05, 1] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 flex h-[86px] w-[86px] items-center justify-center rounded-[24px] border-[2.5px] border-black bg-white shadow-[5px_6px_0_#000] sm:h-[94px] sm:w-[94px]"
      >
        {!reducedMotion && (
          <motion.span
            animate={{ scale: [0.92, 1.48], opacity: [0.65, 0] }}
            transition={{ duration: 2.3, repeat: Infinity, ease: "easeOut" }}
            className="pointer-events-none absolute -inset-1 rounded-[26px] border-2 border-[#4da2ff]"
          />
        )}
        <ReachwaveLogoMark size={48} />
      </motion.div>

      {/* Bottom-Left Latency Gauge Pill */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: [0, 6, 0], rotate: [3, 0.8, 3] }
        }
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
        className="absolute bottom-6 left-6 z-20 inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#55db9c] px-3 py-1 text-[11px] font-extrabold tracking-[0.04em] text-black uppercase shadow-[3px_3px_0_#000] sm:bottom-7 sm:left-8"
      >
        <Gauge className="h-3.5 w-3.5 shrink-0 stroke-[2.4]" aria-hidden="true" />
        <span>0.3s Lock</span>
      </motion.div>

      {/* Bottom-Right Auto-DM Delivered Card */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: [0, -7, 0], rotate: [4.5, 2, 4.5] }
        }
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
        className="absolute right-2 bottom-7 z-20 flex items-center gap-2.5 rounded-[18px] border-2 border-black bg-[#0a0f1c] px-3.5 py-2.5 text-white shadow-[4px_5px_0_#4da2ff] sm:right-3 sm:bottom-8"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4da2ff] text-black">
          <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
        </span>
        <div className="text-left leading-tight">
          <div className="text-[11px] font-extrabold tracking-[0.04em] uppercase">
            Auto-DM Sent
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-[#93c5fd]">
            100% delivered
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ReachwaveAuthScreen({ mode }: ReachwaveAuthScreenProps) {
  const isSignUp = mode === "sign-up";
  const reducedMotion = useReducedMotion() ?? false;
  const searchParams = useSearchParams();
  const redirectTarget = getSafeRedirectUrl(searchParams.get("redirect_url"));

  const { signIn, errors: signInErrors, fetchStatus: signInFetchStatus } = useSignIn();
  const { signUp, errors: signUpErrors, fetchStatus: signUpFetchStatus } = useSignUp();

  const [isRedirecting, setIsRedirecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isBusy =
    isRedirecting ||
    (isSignUp ? signUpFetchStatus === "fetching" : signInFetchStatus === "fetching");

  const activeErrorMessage =
    localError ||
    (isSignUp ? signUpErrors?.global?.[0]?.message : signInErrors?.global?.[0]?.message) ||
    null;

  const handleGoogleContinue = async () => {
    if (isBusy) return;
    setLocalError(null);
    setIsRedirecting(true);

    try {
      const callbackUrl = `/sso-callback?redirect_url=${encodeURIComponent(redirectTarget)}`;
      const result = isSignUp
        ? await signUp.sso({
            strategy: "oauth_google",
            redirectUrl: redirectTarget,
            redirectCallbackUrl: callbackUrl,
          })
        : await signIn.sso({
            strategy: "oauth_google",
            redirectUrl: redirectTarget,
            redirectCallbackUrl: callbackUrl,
          });

      if (result.error) {
        setLocalError(
          result.error.message || "Could not start Google sign-in. Please try again.",
        );
        setIsRedirecting(false);
      }
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Google right now. Please try again.",
      );
      setIsRedirecting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white text-black lg:grid-cols-2">
      {/* Left Showcase Column */}
      <section className="relative flex flex-col justify-between overflow-hidden border-b border-black/15 bg-gradient-to-br from-[#eef6ff] via-[#dceeff] to-[#c9e3ff] px-6 py-7 sm:px-12 sm:py-10 lg:border-r lg:border-b-0">
        {/* Top Header Inside Showcase */}
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2">
            <ReachwaveLogoMark size={34} />
            <span className="inline-flex h-8 items-center rounded-full border border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] text-black uppercase">
              REACHWAVE
            </span>
          </Link>

          {/* Mobile Quick Switch Pill */}
          <Link
            href={isSignUp ? "/sign-in" : "/sign-up"}
            className={`${CUBE_TRIGGER_CLASS} inline-flex items-center justify-center rounded-full border border-black bg-white px-4 py-1.5 text-xs font-extrabold tracking-[0.04em] text-black uppercase [--cube-top-color:#175fd9] lg:hidden`}
          >
            <CubeFlipLabel label={isSignUp ? "Log in" : "Sign up"} />
          </Link>
        </div>

        {/* Center Animated Sticker & Copy */}
        <div className="mx-auto my-8 flex w-full max-w-[440px] flex-col items-start lg:my-auto">
          <div className="w-full py-2">
            <AuthAutomationSticker reducedMotion={reducedMotion} />
          </div>

          <h1 className="mt-6 font-[var(--font-lateral)] text-[clamp(38px,4.5vw,56px)] font-extrabold leading-[0.88] tracking-tight text-black uppercase">
            {isSignUp ? "Sign up for Reachwave" : "Sign in to Reachwave"}
          </h1>
          <p className="mt-3 max-w-[380px] text-[15px] font-medium leading-relaxed text-black/70 sm:text-[16px]">
            {isSignUp
              ? "Here for the first time? Connect your Instagram and start sending instant DMs in 60 seconds."
              : "Welcome back. Jump straight into your automations and live DM logs."}
          </p>
        </div>

        {/* Subtle Meta Verification Footer */}
        <p className="hidden text-xs font-semibold text-black/50 lg:block">
          Official Meta Graph API &middot; AES-256 Encrypted Tokens
        </p>
      </section>

      {/* Right Google Auth Column */}
      <section className="relative flex flex-col justify-between bg-white px-6 py-8 sm:px-12 sm:py-10">
        {/* Top-Right Switch Button */}
        <div className="hidden items-center justify-end gap-3 lg:flex">
          <Link
            href={isSignUp ? "/sign-in" : "/sign-up"}
            className={`${CUBE_TRIGGER_CLASS} inline-flex h-10 items-center justify-center rounded-full border border-black bg-white px-5 text-xs font-extrabold tracking-[0.05em] text-black uppercase transition-colors hover:bg-[#dceeff] [--cube-top-color:#175fd9]`}
          >
            <CubeFlipLabel label={isSignUp ? "Log in" : "Sign up"} />
          </Link>
        </div>

        {/* Centered Single Google OAuth Action */}
        <div className="mx-auto my-auto flex w-full max-w-[360px] flex-col items-center py-8 text-center">
          <button
            type="button"
            onClick={handleGoogleContinue}
            disabled={isBusy}
            className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-black bg-black px-6 text-[14px] font-bold text-white shadow-[0_5px_0_rgba(0,0,0,0.14)] transition-all hover:bg-[#141926] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                  <GoogleMark />
                </span>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          {activeErrorMessage && (
            <div
              role="alert"
              className="mt-4 w-full rounded-2xl border border-[#fb4903]/45 bg-[#fff3ef] px-4 py-3 text-left text-xs font-semibold text-[#b83200]"
            >
              {activeErrorMessage}
            </div>
          )}

          {isSignUp && <div id="clerk-captcha" className="mt-4" />}

          <p className="mt-5 text-[12px] font-medium leading-relaxed text-black/55">
            By continuing, you agree to our{" "}
            <Link
              href="/terms"
              className="font-bold text-black underline underline-offset-4 hover:text-[#175fd9]"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-bold text-black underline underline-offset-4 hover:text-[#175fd9]"
            >
              Privacy Policy
            </Link>
            .{" "}
            <Link
              href={isSignUp ? "/sign-in" : "/sign-up"}
              className="font-bold text-black underline underline-offset-4 hover:text-[#175fd9]"
            >
              {isSignUp ? "Already have an account?" : "First time here?"}
            </Link>
          </p>
        </div>

        {/* Bottom Copyright */}
        <div className="text-center text-[11px] font-medium text-black/45 lg:text-right">
          &copy; {new Date().getFullYear()} Reachwave
        </div>
      </section>
    </div>
  );
}
