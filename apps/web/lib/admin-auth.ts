import "server-only";
import crypto from "node:crypto";

export const ADMIN_GATE_COOKIE_NAME = "rw_admin_gate";
export const ADMIN_GATE_TTL_SECONDS = 2 * 60 * 60; // 2 hours
export const MIN_ADMIN_GATE_SECRET_LENGTH = 32;

export type AdminOperator = "ajay" | "yash";
const ALLOWED_OPERATORS = new Set<AdminOperator>(["ajay", "yash"]);

/**
 * Server-only fail-closed check against the 2-person ADMIN_CLERK_IDS allowlist.
 */
export function isAllowedAdmin(userId: string | null | undefined): boolean {
  if (!userId) return false;
  const allowed = (process.env.ADMIN_CLERK_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowed.length > 0 && allowed.includes(userId);
}

/**
 * Resolves the secret admin path slug from ADMIN_SECRET_PATH.
 * Strictly fail-closed: returns null when unset, empty, "admin", or "ops-console".
 */
export function getAdminSecretPath(): string | null {
  const raw = (process.env.ADMIN_SECRET_PATH || "").trim().replace(/^\/+|\/+$/g, "");
  if (!raw || raw.toLowerCase() === "admin" || raw.toLowerCase() === "ops-console") {
    return null;
  }
  return raw;
}

/**
 * Dedicated HMAC signing secret for rw_admin_gate (minimum 32 chars, no CLERK_SECRET_KEY fallback).
 */
export function getAdminGateSigningSecret(): string | null {
  const secret = process.env.ADMIN_GATE_COOKIE_SECRET?.trim() || "";
  return secret.length >= MIN_ADMIN_GATE_SECRET_LENGTH ? secret : null;
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function timingSafeHexEqual(providedPlain: string, expectedHashHex: string): boolean {
  const normalizedExpected = expectedHashHex.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalizedExpected)) {
    return false;
  }
  const actualHashHex = sha256Hex(providedPlain);
  const a = Buffer.from(actualHashHex, "hex");
  const b = Buffer.from(normalizedExpected, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verifies operator username ("ajay" | "yash"), optional Clerk ID binding, and both hashed passwords.
 * Strictly fail-closed if password hash env vars are unset.
 */
export function verifyAdminOperatorCredentials(input: {
  userId: string;
  username: string;
  password1: string;
  password2: string;
}): { ok: true; operator: AdminOperator } | { ok: false; error: string } {
  const normalizedUser = input.username.trim().toLowerCase() as AdminOperator;
  if (!ALLOWED_OPERATORS.has(normalizedUser)) {
    return { ok: false, error: "Invalid admin operator credentials" };
  }

  const boundClerkId =
    normalizedUser === "ajay"
      ? process.env.ADMIN_AJAY_CLERK_ID?.trim()
      : process.env.ADMIN_YASH_CLERK_ID?.trim();

  if (boundClerkId && boundClerkId !== input.userId) {
    return { ok: false, error: "Operator identity does not match signed-in Clerk account" };
  }

  const pass1Hash =
    (normalizedUser === "ajay"
      ? process.env.ADMIN_AJAY_PASS1_HASH
      : process.env.ADMIN_YASH_PASS1_HASH) || process.env.ADMIN_PASS1_HASH;
  const pass2Hash =
    (normalizedUser === "ajay"
      ? process.env.ADMIN_AJAY_PASS2_HASH
      : process.env.ADMIN_YASH_PASS2_HASH) || process.env.ADMIN_PASS2_HASH;

  if (!pass1Hash?.trim() || !pass2Hash?.trim()) {
    return {
      ok: false,
      error: "Admin dual-password hashes are not configured on the server",
    };
  }

  const ok1 = timingSafeHexEqual(input.password1, pass1Hash);
  const ok2 = timingSafeHexEqual(input.password2, pass2Hash);

  if (!ok1 || !ok2) {
    return { ok: false, error: "Invalid admin operator credentials" };
  }

  return { ok: true, operator: normalizedUser };
}

export function createAdminGateCookieValue(userId: string, operator: AdminOperator): string | null {
  const secret = getAdminGateSigningSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      u: userId,
      op: operator,
      exp: Date.now() + ADMIN_GATE_TTL_SECONDS * 1000,
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminGateCookieValue(
  cookieValue: string | undefined | null,
  expectedUserId: string | null | undefined
): { valid: boolean; operator?: AdminOperator } {
  if (!cookieValue || !expectedUserId) return { valid: false };
  const secret = getAdminGateSigningSecret();
  if (!secret) return { valid: false };

  const parts = cookieValue.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, providedSig] = parts;
  if (!payload || !providedSig || !/^[a-f0-9]{64}$/i.test(providedSig)) {
    return { valid: false };
  }

  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(providedSig.toLowerCase(), "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      u?: string;
      op?: AdminOperator;
      exp?: number;
    };
    if (
      parsed.u !== expectedUserId ||
      !parsed.op ||
      !ALLOWED_OPERATORS.has(parsed.op) ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return { valid: false };
    }
    return { valid: true, operator: parsed.op };
  } catch {
    return { valid: false };
  }
}
