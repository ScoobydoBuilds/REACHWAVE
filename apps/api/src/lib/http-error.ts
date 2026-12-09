import type { Response } from "express";

/**
 * Omits raw internal error/Prisma messages from HTTP JSON payloads in production,
 * while keeping them available in local development and test runs.
 */
export function safeErrorDetails(error: unknown): { details?: string } {
  if (process.env.NODE_ENV === "production") {
    return {};
  }
  const message = error instanceof Error ? error.message : "Unknown error";
  return { details: message };
}

export function logServerError(context: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${context}]`, message);
}

export function sendServerError(
  res: Response,
  context: string,
  publicMessage: string,
  error: unknown,
  status: number = 500
): void {
  if (status >= 500) {
    logServerError(context, error);
  }
  res.status(status).json({
    success: false,
    error: publicMessage,
    ...safeErrorDetails(error),
  });
}
