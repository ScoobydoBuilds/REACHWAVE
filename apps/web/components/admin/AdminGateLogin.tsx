"use client";

import { KeyRound, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ReachwaveLogoMark } from "../ReachwaveVisuals";

export function AdminGateLogin() {
  const router = useRouter();
  const [username, setUsername] = useState<"ajay" | "yash">("ajay");
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin-gate/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password1, password2 }),
      });

      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setError(data.error || "Authentication failed");
        setSubmitting(false);
        return;
      }

      setPassword1("");
      setPassword2("");
      router.refresh();
    } catch {
      setError("Could not reach admin verification endpoint");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f9ff] px-4 py-10 text-black">
      <div className="w-full max-w-[440px] rounded-[28px] border-[1.5px] border-black bg-white p-7 shadow-[6px_7px_0_#000]">
        <div className="flex items-center gap-2.5">
          <ReachwaveLogoMark size={36} />
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border-[1.5px] border-black bg-white px-3 text-[12px] font-extrabold tracking-[0.04em] uppercase">
            REACHWAVE
            <span className="rounded-full border border-black bg-[#ffd731] px-2 py-0.5 text-[10px] font-black">
              ADMIN GATE
            </span>
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-black tracking-tight">Operator Verification</h1>
        <p className="mt-1 text-xs font-semibold text-black/65">
          Clerk session verified. Select your operator profile and enter both admin secrets to
          unlock the console (2-hour HttpOnly session).
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase">Operator</label>
            <div className="grid grid-cols-2 gap-2.5">
              {(["ajay", "yash"] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setUsername(op)}
                  className={`cursor-pointer rounded-2xl border-[1.5px] px-4 py-2.5 text-sm font-black uppercase transition-colors ${
                    username === op
                      ? "border-black bg-[#dceeff] text-black shadow-[2px_3px_0_#000]"
                      : "border-black/25 bg-white text-black/65 hover:border-black"
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="admin-pass-1" className="mb-1.5 block text-xs font-extrabold uppercase">
              Primary Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-black/50" />
              <input
                id="admin-pass-1"
                type="password"
                autoComplete="off"
                required
                value={password1}
                onChange={(e) => setPassword1(e.target.value)}
                placeholder="Enter primary secret..."
                className="w-full rounded-2xl border-[1.5px] border-black bg-[#f8fbff] py-2.5 pr-3.5 pl-10 text-sm font-bold focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-pass-2" className="mb-1.5 block text-xs font-extrabold uppercase">
              Secondary Secret
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-black/50" />
              <input
                id="admin-pass-2"
                type="password"
                autoComplete="off"
                required
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                placeholder="Enter secondary secret..."
                className="w-full rounded-2xl border-[1.5px] border-black bg-[#f8fbff] py-2.5 pr-3.5 pl-10 text-sm font-bold focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#fb4903] bg-[#fff3ef] px-4 py-2.5 text-xs font-bold text-[#b83200]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-black bg-black px-5 py-3 text-sm font-extrabold text-white shadow-[3px_4px_0_#ffd731] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-[#55db9c]" />
                <span>Unlock Admin Console</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
