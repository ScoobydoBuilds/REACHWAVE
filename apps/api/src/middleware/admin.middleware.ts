import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";

export const ADMIN_GATE_HEADER = "x-admin-gate-token";
export const ADMIN_GATE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MIN_ADMIN_GATE_SECRET_LENGTH = 32;

export type AdminOperator = "ajay" | "yash";
const ALLOWED_OPERATORS = new Set<AdminOperator>(["ajay", "yash"]);

declare global {
  namespace Express {
    interface Request {
      adminOperator?: AdminOperator;
    }
  }
}

/**
 * Parses the server-only ADMIN_CLERK_IDS environment variable.
 * Strictly fail-closed: if unset or empty, returns an empty Set so nobody is granted admin access.
 */
export function getAdminAllowlist(): Set<string> {
  const raw = process.env.ADMIN_CLERK_IDS || "";
  const ids = raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
  return new Set(ids);
}

export function isAdminClerkId(clerkId: string | undefined | null): boolean {
  if (!clerkId) return false;
  const allowlist = getAdminAllowlist();
  if (allowlist.size === 0) return false;
  return allowlist.has(clerkId);
}

/**
 * Reads the dedicated ADMIN_GATE_COOKIE_SECRET (must match apps/web and be >= 32 chars).
 * Strictly fail-closed with zero fallback to CLERK_SECRET_KEY.
 */
export function getAdminGateSigningSecret(): string | null {
  const secret = process.env.ADMIN_GATE_COOKIE_SECRET?.trim() || "";
  return secret.length >= MIN_ADMIN_GATE_SECRET_LENGTH ? secret : null;
}

/**
 * Mints a signed admin gate token matching apps/web's rw_admin_gate payload format.
 */
export function createAdminGateToken(
  clerkId: string,
  operator: AdminOperator,
  options?: { expiresAtMs?: number }
): string | null {
  const secret = getAdminGateSigningSecret();
  if (!secret || !clerkId || !ALLOWED_OPERATORS.has(operator)) {
    return null;
  }

  const exp = options?.expiresAtMs ?? Date.now() + ADMIN_GATE_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      u: clerkId,
      op: operator,
      exp,
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

/**
 * Constant-time HMAC-SHA256 verification of X-Admin-Gate-Token against ADMIN_GATE_COOKIE_SECRET,
 * confirming u === expectedClerkId, a valid operator ("ajay" | "yash"), and exp > Date.now().
 */
export function verifyAdminGateToken(
  tokenValue: string | undefined | null,
  expectedClerkId: string | undefined | null
): { valid: boolean; operator?: AdminOperator } {
  if (!tokenValue || !expectedClerkId) {
    return { valid: false };
  }

  const secret = getAdminGateSigningSecret();
  if (!secret) {
    return { valid: false };
  }

  const parts = tokenValue.split(".");
  if (parts.length !== 2) {
    return { valid: false };
  }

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
      u?: unknown;
      op?: unknown;
      exp?: unknown;
    };

    if (
      parsed.u !== expectedClerkId ||
      typeof parsed.op !== "string" ||
      !ALLOWED_OPERATORS.has(parsed.op as AdminOperator) ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= Date.now()
    ) {
      return { valid: false };
    }

    return { valid: true, operator: parsed.op as AdminOperator };
  } catch {
    return { valid: false };
  }
}

/**
 * Express middleware enforcing BOTH:
 * 1) Strict 2-person ADMIN_CLERK_IDS allowlist on the verified Clerk JWT, AND
 * 2) Constant-time verified X-Admin-Gate-Token bound to req.clerkId via ADMIN_GATE_COOKIE_SECRET.
 * Must run AFTER requireUser so req.clerkId and req.user are cryptographically verified.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const clerkId = req.clerkId;

  if (!isAdminClerkId(clerkId)) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Admin privileges required",
    });
    return;
  }

  if (!getAdminGateSigningSecret()) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Admin gate verification secret is not configured",
    });
    return;
  }

  const rawGateHeader = req.headers[ADMIN_GATE_HEADER];
  const gateToken = typeof rawGateHeader === "string" ? rawGateHeader.trim() : undefined;
  const gateResult = verifyAdminGateToken(gateToken, clerkId);

  if (!gateResult.valid) {
    res.status(403).json({
      success: false,
      error: "Forbidden: Valid admin gate token required",
    });
    return;
  }

  req.adminOperator = gateResult.operator;
  next();
}
