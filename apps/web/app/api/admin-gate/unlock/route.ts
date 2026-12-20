import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  ADMIN_GATE_COOKIE_NAME,
  ADMIN_GATE_TTL_SECONDS,
  createAdminGateCookieValue,
  getAdminGateSigningSecret,
  getAdminSecretPath,
  isAllowedAdmin,
  verifyAdminOperatorCredentials,
} from "../../../../lib/admin-auth";

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (entry.resetAt <= now) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(req: Request) {
  if (!getAdminSecretPath()) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const { userId } = await auth();
  if (!userId || !isAllowedAdmin(userId)) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  if (!getAdminGateSigningSecret()) {
    return NextResponse.json(
      {
        success: false,
        error: "Admin gate cookie signing secret is missing or under 32 characters",
      },
      { status: 503 }
    );
  }

  // Key rate limiting directly on verified Clerk userId so rotating X-Forwarded-For cannot bypass the cap
  const rateKey = userId;

  if (isRateLimited(rateKey)) {
    return NextResponse.json(
      { success: false, error: "Too many failed attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  let body: { username?: string; password1?: string; password2?: string };
  try {
    body = (await req.json()) as { username?: string; password1?: string; password2?: string };
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body" }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username : "";
  const password1 = typeof body.password1 === "string" ? body.password1 : "";
  const password2 = typeof body.password2 === "string" ? body.password2 : "";

  if (!username || !password1 || !password2) {
    return NextResponse.json(
      { success: false, error: "Operator name and both passwords are required" },
      { status: 400 }
    );
  }

  const verification = verifyAdminOperatorCredentials({
    userId,
    username,
    password1,
    password2,
  });

  if (!verification.ok) {
    recordFailure(rateKey);
    return NextResponse.json({ success: false, error: verification.error }, { status: 401 });
  }

  const cookieVal = createAdminGateCookieValue(userId, verification.operator);
  if (!cookieVal) {
    return NextResponse.json(
      { success: false, error: "Admin gate cookie signing secret is not configured" },
      { status: 500 }
    );
  }

  failedAttempts.delete(rateKey);

  const response = NextResponse.json({
    success: true,
    operator: verification.operator,
  });

  response.cookies.set(ADMIN_GATE_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_GATE_TTL_SECONDS,
  });

  return response;
}
