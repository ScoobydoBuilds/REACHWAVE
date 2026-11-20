import dotenv from "dotenv";
dotenv.config();

import express, { type Request, type Response } from "express";
import cors from "cors";
import webhookRouter from "./routes/webhook.routes.js";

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

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "Looply API is running",
    timestamp: new Date().toISOString(),
  });
});

let server: ReturnType<typeof app.listen> | undefined;

if (process.env.NODE_ENV !== "test") {
  server = app.listen(PORT, () => {
    console.log(`Looply API server running on port ${PORT}`);
  });
}

export { app, server };
export default app;
