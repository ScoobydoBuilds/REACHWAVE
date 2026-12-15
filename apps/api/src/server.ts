import dotenv from "dotenv";
dotenv.config();

import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { clerkMiddleware } from "@clerk/express";
import { sendServerError } from "./lib/http-error.js";
import { isTestAuthBypassEnabled } from "./middleware/auth.middleware.js";
import { rejectWhenMaintenanceMode } from "./middleware/maintenance.middleware.js";
import webhookRouter from "./routes/webhook.routes.js";
import automationRouter from "./routes/automation.routes.js";
import instagramRouter from "./routes/instagram.routes.js";
import activityRouter from "./routes/activity.routes.js";
import accountRouter from "./routes/account.routes.js";
import supportRouter from "./routes/support.routes.js";
import paymentRouter from "./routes/payment.routes.js";
import adminRouter from "./routes/admin.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first reverse proxy hop so req.ip and express-rate-limit cannot be spoofed via raw X-Forwarded-For
app.set("trust proxy", 1);

// Explicit HTTP security headers for JSON API surface
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
    hsts: {
      maxAge: 63072000,
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    permittedCrossDomainPolicies: { permittedPolicies: "none" },
    referrerPolicy: { policy: "no-referrer" },
  })
);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader(
    "Permissions-Policy",
    "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()"
  );
  next();
});

export function getAllowedCorsOrigins(): Set<string> {
  const raw =
    process.env.ALLOWED_ORIGINS ||
    process.env.FRONTEND_URL ||
    "http://localhost:3000,http://localhost:3001";

  const origins = new Set<string>();
  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origin entries
    }
  }
  return origins;
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (getAllowedCorsOrigins().has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: "Too many webhook requests, please try again shortly" },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: "Too many API requests, please try again later" },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: "Too many admin requests, please slow down" },
});

const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 600 : 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many payment or coupon attempts, please wait 15 minutes before retrying",
  },
});

const supportTicketLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 600 : 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many support tickets submitted, please try again later",
  },
});

// Mount webhook route with express.raw() and 256kb cap for cryptographic signature verification
app.use(
  "/api/webhooks",
  webhookLimiter,
  express.raw({ type: "application/json", limit: "256kb" }),
  webhookRouter
);

// Standard JSON parser with strict 50kb payload cap for API routes
app.use(express.json({ limit: "50kb" }));

// Clerk middleware configuration (strictly from environment variables)
const publishableKey =
  process.env.CLERK_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const secretKey = process.env.CLERK_SECRET_KEY;

if (process.env.NODE_ENV !== "test") {
  if (!publishableKey || !secretKey) {
    throw new Error(
      "Missing required Clerk environment variables: CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY"
    );
  }
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error("Missing required environment variable: DATABASE_URL");
  }
  if (
    !process.env.TOKEN_ENCRYPTION_KEY ||
    process.env.TOKEN_ENCRYPTION_KEY.trim().length < 32
  ) {
    throw new Error(
      "Missing or weak TOKEN_ENCRYPTION_KEY: must be at least 32 characters"
    );
  }
}

const globalForProcessHandlers = globalThis as unknown as {
  __reachwaveProcessHandlersRegistered?: boolean;
};

if (!globalForProcessHandlers.__reachwaveProcessHandlersRegistered) {
  globalForProcessHandlers.__reachwaveProcessHandlersRegistered = true;

  process.on("unhandledRejection", (reason) => {
    console.error(
      "[Process] Unhandled Promise Rejection:",
      reason instanceof Error ? reason.message : String(reason)
    );
  });

  process.on("uncaughtException", (err) => {
    console.error("[Process] Uncaught Exception:", err.message);
  });
}

app.use((req, res, next) => {
  // Require BOTH NODE_ENV === "test" and ALLOW_TEST_AUTH_BYPASS === "true" for simulated test headers
  if (isTestAuthBypassEnabled() && req.headers["x-test-clerk-id"]) {
    return next();
  }

  if (!publishableKey || !secretKey) {
    return next();
  }

  return clerkMiddleware({
    publishableKey,
    secretKey,
  })(req, res, next);
});

const blockWritesDuringMaintenance = (
  req: Request,
  res: Response,
  next: express.NextFunction
) => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next();
    return;
  }
  void rejectWhenMaintenanceMode(req, res, next);
};

// Prevent shared proxies and browser caches from storing authenticated API responses
app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  next();
});

// Mount authenticated API routes with rate limiting & maintenance write guard
app.use("/api/automations", apiLimiter, blockWritesDuringMaintenance, automationRouter);
app.use("/api/instagram", apiLimiter, blockWritesDuringMaintenance, instagramRouter);
app.use("/api/activity", apiLimiter, activityRouter);
app.use("/api/account/redeem-coupon", sensitiveActionLimiter);
app.use("/api/account", apiLimiter, accountRouter);
app.post("/api/support", supportTicketLimiter);
app.use("/api/support", apiLimiter, supportRouter);
app.use("/api/payments", sensitiveActionLimiter, paymentRouter);
app.use("/api/admin", adminLimiter, adminRouter);
// Standard Razorpay endpoint aliases (/api/create-order & /api/verify-payment)
app.use("/api/create-order", sensitiveActionLimiter);
app.use("/api/verify-payment", sensitiveActionLimiter);
app.use("/api", apiLimiter, paymentRouter);

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "Looply API is running",
    timestamp: new Date().toISOString(),
  });
});

// Global JSON error handler — prevents HTML stack trace or internal path leakage
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === "entity.too.large" || err?.status === 413) {
    res.status(413).json({
      success: false,
      error: "Request payload too large",
    });
    return;
  }

  if (err instanceof SyntaxError && (err as { status?: number }).status === 400 && "body" in err) {
    res.status(400).json({
      success: false,
      error: "Malformed JSON request body",
    });
    return;
  }

  sendServerError(res, "GlobalErrorHandler", "Internal server error", err, 500);
});

let server: ReturnType<typeof app.listen> | undefined;

// Guard against auto-listen when running tests
if (process.env.NODE_ENV !== "test") {
  server = app.listen(PORT, () => {
    process.stdout.write(`Looply API server running on port ${PORT}\n`);
  });
}

export { app, server };
export default app;
