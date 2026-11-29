import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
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
 * - Auto-provisions from Clerk if webhook synchronization hasn't occurred yet.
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

    let user = await prisma.user.findUnique({
      where: { clerkId },
    });

    // Auto-provision user from Clerk if not yet persisted via webhook
    if (!user && process.env.NODE_ENV !== "test") {
      try {
        const clerkUser = await clerkClient.users.getUser(clerkId);
        if (clerkUser) {
          const primaryEmail =
            clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
            clerkUser.emailAddresses?.[0]?.emailAddress ||
            `${clerkId}@clerk.user`;

          user = await prisma.user.upsert({
            where: { clerkId },
            create: {
              clerkId,
              email: primaryEmail,
              firstName: clerkUser.firstName || null,
              lastName: clerkUser.lastName || null,
              imageUrl: clerkUser.imageUrl || null,
            },
            update: {
              email: primaryEmail,
              firstName: clerkUser.firstName || null,
              lastName: clerkUser.lastName || null,
              imageUrl: clerkUser.imageUrl || null,
            },
          });
        }
      } catch (err) {
        // Fall through to 401 if Clerk user lookup fails
      }
    }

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
