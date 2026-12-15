import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

// Load environment variables from cwd and from apps/api/.env fallback
dotenv.config();
if (!process.env.DATABASE_URL) {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(currentDir, "../../.env") });
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * Builds a strict TLS node-postgres PoolConfig for @prisma/adapter-pg:
 * 1. Certificate verification (`rejectUnauthorized: true`) is ALWAYS enforced across all
 *    environments (development, test, staging, and production).
 * 2. When `DB_SSL_CA` or `DB_SSL_CA_PATH` is provided, loads the trusted CA bundle,
 *    strips `sslmode` / `sslrootcert` / `uselibpqcompat` query parameters from the URL
 *    (so `pg-connection-string` does not overwrite `config.ssl`), and sets
 *    `ssl: { ca, rejectUnauthorized: true }`.
 * 3. When no custom CA is supplied on a TLS connection, enforces `sslmode=verify-full`
 *    (silencing legacy `pg-connection-string` alias warnings while keeping strict verification).
 */
export function resolvePgPoolConfig(
  rawConnectionString: string | undefined = process.env.DATABASE_URL,
  env: NodeJS.ProcessEnv = process.env
): pg.PoolConfig {
  if (!rawConnectionString) {
    return { connectionString: rawConnectionString };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawConnectionString);
  } catch {
    return { connectionString: rawConnectionString };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocalHost = LOCAL_HOSTS.has(hostname);
  const rawSslMode = parsed.searchParams.get("sslmode")?.toLowerCase() ?? null;

  const poolMax = env.NODE_ENV === "test" ? 2 : 5;

  // Preserve plain non-TLS connections only for localhost without sslmode or explicit sslmode=disable
  if (
    rawSslMode === "disable" ||
    (isLocalHost && !rawSslMode && !env.DB_SSL_CA && !env.DB_SSL_CA_BASE64 && !env.DB_SSL_CA_PATH)
  ) {
    return { connectionString: rawConnectionString, max: poolMax };
  }

  const resolveCaFile = (rawPath: string): string => {
    const resolved = path.resolve(rawPath);
    if (!fs.existsSync(resolved) && fs.existsSync(`${resolved}.crt`)) {
      return fs.readFileSync(`${resolved}.crt`, "utf8");
    }
    return fs.readFileSync(resolved, "utf8");
  };

  const customCa = env.DB_SSL_CA_BASE64?.trim()
    ? Buffer.from(env.DB_SSL_CA_BASE64.trim(), "base64").toString("utf8")
    : env.DB_SSL_CA?.trim()
      ? env.DB_SSL_CA.trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n")
      : env.DB_SSL_CA_PATH?.trim()
        ? resolveCaFile(env.DB_SSL_CA_PATH.trim())
        : undefined;

  if (customCa) {
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("sslrootcert");
    parsed.searchParams.delete("uselibpqcompat");
    return {
      connectionString: parsed.toString(),
      max: poolMax,
      ssl: {
        ca: customCa,
        rejectUnauthorized: true,
      },
    };
  }

  parsed.searchParams.delete("uselibpqcompat");
  parsed.searchParams.set("sslmode", "verify-full");

  return {
    connectionString: parsed.toString(),
    max: poolMax,
  };
}

const adapter = new PrismaPg(resolvePgPoolConfig(process.env.DATABASE_URL));

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
