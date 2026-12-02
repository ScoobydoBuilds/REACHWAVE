import dotenv from "dotenv";
dotenv.config();

import express, { type Request, type Response } from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import webhookRouter from "./routes/webhook.routes.js";
import automationRouter from "./routes/automation.routes.js";
import instagramRouter from "./routes/instagram.routes.js";
import activityRouter from "./routes/activity.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());

// Mount webhook route with express.raw() for cryptographic signature verification
app.use(
  "/api/webhooks",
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
  // In test environment with simulated test identity, bypass remote token validation
  if (process.env.NODE_ENV === "test" && req.headers["x-test-clerk-id"]) {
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

// Mount automation management routes
app.use("/api/automations", automationRouter);

// Mount Instagram account connection routes
app.use("/api/instagram", instagramRouter);

// Mount automation execution activity routes
app.use("/api/activity", activityRouter);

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
    console.log(`Looply API server running on port ${PORT}`);
  });
}

export { app, server };
export default app;
