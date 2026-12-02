"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ReachwaveLogoMark } from "../../components/ReachwaveVisuals";

function SSOCallbackInner() {
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect_url");
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/dashboard";

  return (
    <>
      <AuthenticateWithRedirectCallback
        signInForceRedirectUrl={safeRedirect}
        signUpForceRedirectUrl={safeRedirect}
        signInFallbackRedirectUrl="/dashboard"
        signUpFallbackRedirectUrl="/dashboard"
      />
      <div id="clerk-captcha" />
    </>
  );
}

export default function SSOCallbackPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#dceeff] px-6 text-center text-black">
      <div className="flex flex-col items-center gap-4 rounded-[28px] border border-black bg-white px-8 py-7 shadow-[6px_6px_0_#000]">
        <ReachwaveLogoMark size={40} />
        <div className="flex items-center gap-2.5 text-sm font-bold text-black">
          <Loader2 className="h-4 w-4 animate-spin text-[#175fd9]" aria-hidden="true" />
          <span>Finishing Google sign-in...</span>
        </div>
        <p className="text-xs font-medium text-black/60">
          Taking you to your Reachwave dashboard.
        </p>
      </div>
      <Suspense>
        <SSOCallbackInner />
      </Suspense>
    </div>
  );
}
