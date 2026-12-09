import dotenv from "dotenv";
dotenv.config();

import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { clerkMiddleware } from "@clerk/express";
import { isTestAuthBypassEnabled } from "./middleware/auth.middleware.js";
import { rejectWhenMaintenanceMode } from "./middleware/maintenance.middleware.js";
import webhookRouter from "./routes/webhook.routes.js";
import automationRouter from "./routes/automation.routes.js";
import instagramRouter from "./routes/instagram.routes.js";
import activityRouter from "./routes/activity.routes.js";
import accountRouter from "./routes/account.routes.js";
import supportRouter from "./routes/support.routes.js";
import adminRouter from "./routes/admin.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first reverse proxy hop so req.ip and express-rate-limit cannot be spoofed via raw X-Forwarded-For
app.set("trust proxy", 1);

// Standard HTTP security headers (X-Frame-Options, X-Content-Type-Options, HSTS, etc.)
app.use(helmet());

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

// Mount webhook route with express.raw() for cryptographic signature verification
app.use(
  "/api/webhooks",
  webhookLimiter,
  express.raw({ type: "application/json" }),
  webhookRouter
);

// Standard JSON parser for other API routes
app.use(express.json());

// Clerk middleware configuration (strictly from environment variables)
const publishableKey =
  process.env.CLERK_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const secretKey = process.env.CLERK_SECRET_KEY;

if (process.env.NODE_ENV !== "test" && (!publishableKey || !secretKey)) {
  throw new Error(
    "Missing required Clerk environment variables: CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY"
  );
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

// Mount authenticated API routes with rate limiting & maintenance write guard
app.use("/api/automations", apiLimiter, blockWritesDuringMaintenance, automationRouter);
app.use("/api/instagram", apiLimiter, blockWritesDuringMaintenance, instagramRouter);
app.use("/api/activity", apiLimiter, activityRouter);
app.use("/api/account", apiLimiter, accountRouter);
app.use("/api/support", apiLimiter, supportRouter);
app.use("/api/admin", adminLimiter, adminRouter);

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "Looply API is running",
    timestamp: new Date().toISOString(),
  });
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
