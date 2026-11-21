import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { prisma } from "../lib/prisma.js";
import type { User } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      clerkId?: string;
    }
  }
}

/**
 * Middleware that authenticates incoming requests via Clerk.
 * - Extracts and verifies Clerk session token.
 * - Resolves the internal database User record via clerkId.
 * - Enforces tenant isolation by populating req.user.
 * - Supports test-environment header simulation for deterministic testing.
 */
export async function requireUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let clerkId: string | null | undefined = null;

    // In test environment, allow passing a test Clerk ID header for mock testing
    if (process.env.NODE_ENV === "test" && req.headers["x-test-clerk-id"]) {
      clerkId = req.headers["x-test-clerk-id"] as string;
    } else {
      // Derive identity from verified Clerk session
      const auth = getAuth(req);
      clerkId = auth?.userId;
    }

    if (!clerkId) {
      res.status(401).json({
        success: false,
        error: "Unauthorized: Missing or invalid authentication token",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { clerkId },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: "Unauthorized: User account not found in database",
      });
      return;
    }

    req.user = user;
    req.clerkId = clerkId;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: "Authentication failed",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
