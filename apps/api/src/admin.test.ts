import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { verifyCashfreeWebhookSignature } from "./lib/cashfree-webhook.js";
import { encryptToken, decryptToken } from "./lib/crypto.js";
import { safeErrorDetails } from "./lib/http-error.js";
import { prisma, resolvePgPoolConfig } from "./lib/prisma.js";
import { getAdminAllowlist, isAdminClerkId } from "./middleware/admin.middleware.js";
import { isTestAuthBypassEnabled } from "./middleware/auth.middleware.js";
import {
  addBlockedDomainSchema,
  createAdminCouponSchema,
  createDataDeletionSchema,
  updateAdminSettingSchema,
  updateAdminUserSchema,
} from "./schemas/admin.schema.js";
import { app, getAllowedCorsOrigins } from "./server.js";
import { automationService } from "./services/automation.service.js";
import { instagramWebhookService } from "./services/instagram-webhook.service.js";

test("Admin allowlist is strictly fail-closed when ADMIN_CLERK_IDS is unset or empty", () => {
  const prev = process.env.ADMIN_CLERK_IDS;
  try {
    delete process.env.ADMIN_CLERK_IDS;
    assert.equal(getAdminAllowlist().size, 0);
    assert.equal(isAdminClerkId("user_anyone"), false);

    process.env.ADMIN_CLERK_IDS = "   ,  ";
    assert.equal(getAdminAllowlist().size, 0);
    assert.equal(isAdminClerkId("user_anyone"), false);
  } finally {
    if (prev === undefined) delete process.env.ADMIN_CLERK_IDS;
    else process.env.ADMIN_CLERK_IDS = prev;
  }
});

test("Admin allowlist permits ONLY the configured 2 Clerk IDs, denies all others, and rejects impersonation/actor sessions", () => {
  const prev = process.env.ADMIN_CLERK_IDS;
  try {
    process.env.ADMIN_CLERK_IDS = "user_founder_1, user_founder_2";
    assert.equal(isAdminClerkId("user_founder_1"), true);
    assert.equal(isAdminClerkId("user_founder_2"), true);
    assert.equal(isAdminClerkId("user_founder_1", { isActorSession: false }), true);
    assert.equal(isAdminClerkId("user_founder_1", { isActorSession: true }), false);
    assert.equal(isAdminClerkId("user_random_3"), false);
    assert.equal(isAdminClerkId(""), false);
    assert.equal(isAdminClerkId(null), false);
    assert.equal(isAdminClerkId(undefined), false);
  } finally {
    if (prev === undefined) delete process.env.ADMIN_CLERK_IDS;
    else process.env.ADMIN_CLERK_IDS = prev;
  }
});

test("[CRITICAL-01] crypto.ts fails closed in production when TOKEN_ENCRYPTION_KEY is missing or <32 chars and ignores META_APP_SECRET", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevKey = process.env.TOKEN_ENCRYPTION_KEY;
  const prevMeta = process.env.META_APP_SECRET;

  try {
    process.env.NODE_ENV = "production";
    delete process.env.TOKEN_ENCRYPTION_KEY;
    process.env.META_APP_SECRET = "meta_secret_over_32_characters_long_should_not_be_used";

    assert.throws(
      () => encryptToken("secret_suat_token"),
      /Missing required TOKEN_ENCRYPTION_KEY/
    );

    process.env.TOKEN_ENCRYPTION_KEY = "too_short_key";
    assert.throws(
      () => encryptToken("secret_suat_token"),
      /Weak TOKEN_ENCRYPTION_KEY/
    );

    process.env.TOKEN_ENCRYPTION_KEY = "prod_valid_32_byte_minimum_encryption_key_99!";
    const ct = encryptToken("secret_suat_token");
    assert.equal(decryptToken(ct), "secret_suat_token");
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevKey === undefined) delete process.env.TOKEN_ENCRYPTION_KEY;
    else process.env.TOKEN_ENCRYPTION_KEY = prevKey;
    if (prevMeta === undefined) delete process.env.META_APP_SECRET;
    else process.env.META_APP_SECRET = prevMeta;
  }
});

test("[HIGH-02] CORS allowlist extracts exact origins and excludes untrusted third-party origins", () => {
  const prevAllowed = process.env.ALLOWED_ORIGINS;
  const prevFrontend = process.env.FRONTEND_URL;

  try {
    delete process.env.ALLOWED_ORIGINS;
    process.env.FRONTEND_URL = "https://app.reachwave.in/dashboard?connected=true";

    const origins = getAllowedCorsOrigins();
    assert.equal(origins.has("https://app.reachwave.in"), true);
    assert.equal(origins.has("https://evil.example"), false);
  } finally {
    if (prevAllowed === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = prevAllowed;
    if (prevFrontend === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = prevFrontend;
  }
});

test("[HIGH-04] Admin Zod schemas enforce strict whitelists, bounds, and domain normalization", () => {
  assert.equal(
    updateAdminSettingSchema.safeParse({ key: "arbitraryKey", value: "true" }).success,
    false
  );
  assert.equal(
    updateAdminSettingSchema.safeParse({ key: "pauseOutboundDms", value: "yes" }).success,
    false
  );
  assert.equal(
    updateAdminSettingSchema.safeParse({ key: "pauseOutboundDms", value: "true" }).success,
    true
  );

  assert.equal(
    createAdminCouponSchema.safeParse({ code: "bad", percentOff: 250 }).success,
    false
  );
  const validCoupon = createAdminCouponSchema.safeParse({ code: "launch50", percentOff: 50 });
  assert.equal(validCoupon.success, true);
  if (validCoupon.success) {
    assert.equal(validCoupon.data.code, "LAUNCH50");
  }

  const parsedDomain = addBlockedDomainSchema.safeParse({
    domain: "https://Sub.Evil-Links.XYZ/phish?x=1",
  });
  assert.equal(parsedDomain.success, true);
  if (parsedDomain.success) {
    assert.equal(parsedDomain.data.domain, "sub.evil-links.xyz");
  }
  assert.equal(addBlockedDomainSchema.safeParse({ domain: "not a domain" }).success, false);

  assert.equal(
    updateAdminUserSchema.safeParse({ isSuspended: true, role: "SUPER_ADMIN" }).success,
    false
  );

  const deletionParsed = createDataDeletionSchema.safeParse({ targetHandle: "@Creator_22" });
  assert.equal(deletionParsed.success, true);
  if (deletionParsed.success) {
    assert.equal(deletionParsed.data.targetHandle, "Creator_22");
  }
});

test("[HIGH-03 & MEDIUM-03] Committed admin Prisma migration enables RLS across all 12 public tables", () => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const migrationPath = path.resolve(
    currentDir,
    "../prisma/migrations/20261209225500_add_admin_panel/migration.sql"
  );
  assert.equal(fs.existsSync(migrationPath), true);

  const sql = fs.readFileSync(migrationPath, "utf8");
  const expectedTables = [
    "User",
    "InstagramAccount",
    "AutomationRule",
    "AutomationExecution",
    "CommentReplyLock",
    "Subscription",
    "CouponCode",
    "SupportTicket",
    "BlockedDomain",
    "DataDeletionRequest",
    "AdminAuditLog",
    "SystemSetting",
  ];

  for (const table of expectedTables) {
    assert.match(
      sql,
      new RegExp(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`),
      `Expected RLS enabled for ${table}`
    );
  }
});

test("resolvePgPoolConfig ALWAYS enforces strict TLS (rejectUnauthorized is never false) and supports DB_SSL_CA_PATH", () => {
  const sampleUrl =
    "postgresql://postgres.ref:Pass%401@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres?sslmode=require&sslrootcert=old.pem&uselibpqcompat=true";

  // 1. Across every environment without custom CA, enforces sslmode=verify-full and never sets rejectUnauthorized: false
  for (const nodeEnv of ["development", "test", "staging", "production"]) {
    const cfg = resolvePgPoolConfig(sampleUrl, {
      NODE_ENV: nodeEnv,
      DB_SSL_ALLOW_SELF_SIGNED: "true",
    } as NodeJS.ProcessEnv);

    assert.ok(cfg.connectionString?.includes("sslmode=verify-full"));
    assert.equal(cfg.connectionString?.includes("uselibpqcompat"), false);
    if (typeof cfg.ssl === "object" && cfg.ssl !== null) {
      assert.notEqual(cfg.ssl.rejectUnauthorized, false);
    }
  }

  // 2. With DB_SSL_CA_PATH, loads CA file, strips sslmode/sslrootcert, and enforces rejectUnauthorized: true
  const tmpCaFile = path.join(os.tmpdir(), `reachwave-test-ca-${process.pid}.pem`);
  const mockPem = "-----BEGIN CERTIFICATE-----\nMIIB_MOCK_SUPABASE_CA\n-----END CERTIFICATE-----\n";
  fs.writeFileSync(tmpCaFile, mockPem, "utf8");
  try {
    const caCfg = resolvePgPoolConfig(sampleUrl, {
      NODE_ENV: "development",
      DB_SSL_CA_PATH: tmpCaFile,
    } as NodeJS.ProcessEnv);

    assert.equal(caCfg.connectionString?.includes("sslmode="), false);
    assert.equal(caCfg.connectionString?.includes("sslrootcert="), false);
    assert.equal(caCfg.connectionString?.includes("uselibpqcompat="), false);
    assert.deepEqual(caCfg.ssl, {
      ca: mockPem,
      rejectUnauthorized: true,
    });
  } finally {
    fs.unlinkSync(tmpCaFile);
  }

  // 2b. With DB_SSL_CA_BASE64, decodes PEM and enforces rejectUnauthorized: true
  const b64Cfg = resolvePgPoolConfig(sampleUrl, {
    NODE_ENV: "production",
    DB_SSL_CA_BASE64: Buffer.from(mockPem, "utf8").toString("base64"),
  } as NodeJS.ProcessEnv);
  assert.equal(b64Cfg.connectionString?.includes("sslmode="), false);
  assert.deepEqual(b64Cfg.ssl, {
    ca: mockPem,
    rejectUnauthorized: true,
  });

  // 3. Plain localhost URL without sslmode stays non-TLS
  const localCfg = resolvePgPoolConfig(
    "postgresql://postgres:postgres@localhost:5432/looply_dev",
    { NODE_ENV: "development" } as NodeJS.ProcessEnv
  );
  assert.equal(
    localCfg.connectionString,
    "postgresql://postgres:postgres@localhost:5432/looply_dev"
  );
});

test("[MEDIUM-01, MEDIUM-04 & LOW-01] Tier 2 error redaction, constant-time challenge verify, and test auth bypass gate", () => {
  // 1. safeErrorDetails omits raw details in production
  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    assert.deepEqual(safeErrorDetails(new Error("Prisma secret host leak")), {});

    process.env.NODE_ENV = "development";
    assert.deepEqual(safeErrorDetails(new Error("Dev detail")), { details: "Dev detail" });
  } finally {
    process.env.NODE_ENV = prevEnv;
  }

  // 2. isTestAuthBypassEnabled requires BOTH NODE_ENV=test and ALLOW_TEST_AUTH_BYPASS=true
  assert.equal(
    isTestAuthBypassEnabled({ NODE_ENV: "test" } as NodeJS.ProcessEnv),
    false
  );
  assert.equal(
    isTestAuthBypassEnabled({
      NODE_ENV: "production",
      ALLOW_TEST_AUTH_BYPASS: "true",
    } as NodeJS.ProcessEnv),
    false
  );
  assert.equal(
    isTestAuthBypassEnabled({
      NODE_ENV: "test",
      ALLOW_TEST_AUTH_BYPASS: "true",
    } as NodeJS.ProcessEnv),
    true
  );

  // 3. Constant-time Meta webhook challenge verification
  const prevToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
  try {
    process.env.META_WEBHOOK_VERIFY_TOKEN = "my_secret_verify_token";
    assert.deepEqual(
      instagramWebhookService.verifySubscriptionChallenge(
        "subscribe",
        "my_secret_verify_token",
        "123456"
      ),
      { isValid: true, challenge: "123456" }
    );
    assert.deepEqual(
      instagramWebhookService.verifySubscriptionChallenge(
        "subscribe",
        "wrong_token",
        "123456"
      ),
      { isValid: false }
    );
  } finally {
    if (prevToken === undefined) delete process.env.META_WEBHOOK_VERIFY_TOKEN;
    else process.env.META_WEBHOOK_VERIFY_TOKEN = prevToken;
  }
});

test("End-to-end Admin ↔ User wiring: plan limits, coupons, support tickets, View-As audit, maintenance 503, and suspension 403", async () => {
  const prevAdmins = process.env.ADMIN_CLERK_IDS;
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const adminClerkId = `clerk_e2e_admin_${suffix}`;
  const memberClerkId = `clerk_e2e_member_${suffix}`;
  const couponCode = `E2E_${suffix}`.slice(0, 24).toUpperCase();

  process.env.ADMIN_CLERK_IDS = adminClerkId;

  const adminHeaders = {
    "x-test-clerk-id": adminClerkId,
  };
  const adminJsonHeaders = {
    "Content-Type": "application/json",
    ...adminHeaders,
  };

  const srv = app.listen(0);
  const addr = srv.address();
  const baseUrl =
    addr && typeof addr === "object" ? `http://127.0.0.1:${addr.port}` : "http://127.0.0.1:0";

  let adminUserId = "";
  let memberUserId = "";
  let createdCouponId = "";
  let partialCouponId = "";

  try {
    const adminUser = await prisma.user.create({
      data: {
        clerkId: adminClerkId,
        email: `admin_${suffix}@reachwave.test`,
        firstName: "Admin",
      },
    });
    const memberUser = await prisma.user.create({
      data: {
        clerkId: memberClerkId,
        email: `member_${suffix}@reachwave.test`,
        firstName: "Member",
      },
    });
    adminUserId = adminUser.id;
    memberUserId = memberUser.id;

    // 1. Non-admin gets 403 on /api/admin/overview; impersonation/actor token gets 403; direct allowlisted admin gets 200
    const deniedRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    assert.equal(deniedRes.status, 403);

    const actorRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: {
        "x-test-clerk-id": adminClerkId,
        "x-test-clerk-actor": "user_impersonator_999",
      },
    });
    assert.equal(actorRes.status, 403);

    const allowedOverviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: adminHeaders,
    });
    assert.equal(allowedOverviewRes.status, 200);

    // 2. Member starts on STARTER (accountLimit = 1) and API emits strict security & no-store headers
    const initialStatusRes = await fetch(`${baseUrl}/api/account/status`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    assert.equal(initialStatusRes.status, 200);
    assert.match(initialStatusRes.headers.get("content-security-policy") ?? "", /default-src 'none'/);
    assert.match(initialStatusRes.headers.get("permissions-policy") ?? "", /camera=\(\)/);
    assert.match(initialStatusRes.headers.get("strict-transport-security") ?? "", /max-age=63072000/);
    assert.equal(initialStatusRes.headers.get("x-frame-options"), "DENY");
    assert.equal(initialStatusRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(initialStatusRes.headers.get("referrer-policy"), "no-referrer");
    assert.equal(initialStatusRes.headers.get("x-permitted-cross-domain-policies"), "none");
    assert.equal(initialStatusRes.headers.get("cross-origin-resource-policy"), "cross-origin");
    assert.equal(initialStatusRes.headers.get("cache-control"), "private, no-store, max-age=0");
    assert.equal(initialStatusRes.headers.get("x-powered-by"), null);

    const initialStatus = (await initialStatusRes.json()) as any;
    assert.equal(initialStatus.data.planTier, "STARTER");
    assert.equal(initialStatus.data.accountLimit, 1);

    // 2b. Partial-discount coupon (<100%) cannot bypass checkout to grant free PRO
    const partialCode = `PART_${suffix}`.slice(0, 24).toUpperCase();
    const createPartialRes = await fetch(`${baseUrl}/api/admin/billing/coupons`, {
      method: "POST",
      headers: adminJsonHeaders,
      body: JSON.stringify({
        code: partialCode,
        discountLabel: "25% Off",
        percentOff: 25,
        maxUses: 5,
      }),
    });
    assert.equal(createPartialRes.status, 201);
    partialCouponId = ((await createPartialRes.json()) as any).data.id;

    const partialRedeemRes = await fetch(`${baseUrl}/api/account/redeem-coupon`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": memberClerkId,
      },
      body: JSON.stringify({ code: partialCode }),
    });
    assert.equal(partialRedeemRes.status, 400);

    // 3. Admin creates a 100% coupon (maxUses: 2) -> Member redeems once -> duplicate redeem by same user returns 409
    const createCouponRes = await fetch(`${baseUrl}/api/admin/billing/coupons`, {
      method: "POST",
      headers: adminJsonHeaders,
      body: JSON.stringify({
        code: couponCode,
        discountLabel: "100% E2E VIP",
        percentOff: 100,
        maxUses: 2,
      }),
    });
    assert.equal(createCouponRes.status, 201);
    const couponBody = (await createCouponRes.json()) as any;
    createdCouponId = couponBody.data.id;

    const redeemRes = await fetch(`${baseUrl}/api/account/redeem-coupon`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": memberClerkId,
      },
      body: JSON.stringify({ code: couponCode }),
    });
    assert.equal(redeemRes.status, 200);

    const dupRedeemRes = await fetch(`${baseUrl}/api/account/redeem-coupon`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": memberClerkId,
      },
      body: JSON.stringify({ code: couponCode }),
    });
    assert.equal(dupRedeemRes.status, 409);

    const proStatusRes = await fetch(`${baseUrl}/api/account/status`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    const proStatus = (await proStatusRes.json()) as any;
    assert.equal(proStatus.data.planTier, "PRO");
    assert.equal(proStatus.data.accountLimit, 5);

    // 4. Member creates support ticket -> Admin replies & resolves -> Member sees adminReply
    const createTicketRes = await fetch(`${baseUrl}/api/support`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-test-clerk-id": memberClerkId,
      },
      body: JSON.stringify({
        subject: "Webhook test issue",
        message: "My new Instagram reel comments are not firing DMs.",
        category: "WEBHOOK",
        priority: "HIGH",
      }),
    });
    assert.equal(createTicketRes.status, 201);
    const createdTicket = ((await createTicketRes.json()) as any).data;

    const replyTicketRes = await fetch(`${baseUrl}/api/admin/support/${createdTicket.id}`, {
      method: "PATCH",
      headers: adminJsonHeaders,
      body: JSON.stringify({
        status: "RESOLVED",
        adminReply: "Re-subscribed your webhook — you are good to go!",
      }),
    });
    assert.equal(replyTicketRes.status, 200);

    const userTicketsRes = await fetch(`${baseUrl}/api/support`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    const userTickets = ((await userTicketsRes.json()) as any).data;
    assert.equal(userTickets[0].status, "RESOLVED");
    assert.equal(userTickets[0].adminReply, "Re-subscribed your webhook — you are good to go!");

    // 5. Admin inspects user workspace ("View As") -> writes USER_VIEW_AS_INSPECTED to AdminAuditLog
    const inspectRes = await fetch(`${baseUrl}/api/admin/users/${memberUserId}/inspect`, {
      headers: adminHeaders,
    });
    assert.equal(inspectRes.status, 200);
    const inspectLog = await prisma.adminAuditLog.findFirst({
      where: {
        adminClerkId,
        action: "USER_VIEW_AS_INSPECTED",
        targetId: memberUserId,
      },
    });
    assert.ok(inspectLog);

    // 6. Admin publishes broadcastBanner -> visible immediately on member's GET /api/account/status
    const bannerMsg = `Meta Graph maintenance notice ${suffix}`;
    const setBannerRes = await fetch(`${baseUrl}/api/admin/system/settings`, {
      method: "PUT",
      headers: adminJsonHeaders,
      body: JSON.stringify({ key: "broadcastBanner", value: bannerMsg }),
    });
    assert.equal(setBannerRes.status, 200);

    const statusWithBanner = await fetch(`${baseUrl}/api/account/status`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    const bannerData = ((await statusWithBanner.json()) as any).data;
    assert.equal(bannerData.broadcastBanner, bannerMsg);

    await fetch(`${baseUrl}/api/admin/system/settings`, {
      method: "PUT",
      headers: adminJsonHeaders,
      body: JSON.stringify({ key: "broadcastBanner", value: "" }),
    });

    // 7. Admin suspends member -> member's API requests are blocked with 403 ACCOUNT_SUSPENDED
    const suspendRes = await fetch(`${baseUrl}/api/admin/users/${memberUserId}`, {
      method: "PATCH",
      headers: adminJsonHeaders,
      body: JSON.stringify({ isSuspended: true }),
    });
    assert.equal(suspendRes.status, 200);

    const suspendedUserCall = await fetch(`${baseUrl}/api/account/status`, {
      headers: { "x-test-clerk-id": memberClerkId },
    });
    assert.equal(suspendedUserCall.status, 403);
    const suspendedJson = (await suspendedUserCall.json()) as any;
    assert.equal(suspendedJson.code, "ACCOUNT_SUSPENDED");
  } finally {
    await prisma.systemSetting.deleteMany({ where: { key: "broadcastBanner" } }).catch(() => {});
    if (createdCouponId || partialCouponId) {
      await prisma.couponCode
        .deleteMany({ where: { id: { in: [createdCouponId, partialCouponId].filter(Boolean) } } })
        .catch(() => {});
    }
    await prisma.adminAuditLog.deleteMany({ where: { adminClerkId } }).catch(() => {});
    await prisma.user
      .deleteMany({ where: { id: { in: [adminUserId, memberUserId].filter(Boolean) } } })
      .catch(() => {});

    await new Promise<void>((resolve) => srv.close(() => resolve()));
    if (prevAdmins === undefined) delete process.env.ADMIN_CLERK_IDS;
    else process.env.ADMIN_CLERK_IDS = prevAdmins;
  }
});

test("Cashfree webhook signature verifier validates HMAC-SHA256 in constant time and blocks replays", () => {
  const secret = "cf_whsec_test_1234567890";
  const nowMs = 1_700_000_000_000;
  const ts = String(nowMs);
  const rawBody = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order_id: "ord_1" } });

  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${ts}${rawBody}`, "utf8")
    .digest("base64");

  assert.equal(
    verifyCashfreeWebhookSignature(
      rawBody,
      { "x-webhook-signature": validSig, "x-webhook-timestamp": ts },
      secret,
      { nowMs }
    ),
    true
  );

  // Tampered payload rejected
  assert.equal(
    verifyCashfreeWebhookSignature(
      rawBody.replace("ord_1", "ord_2"),
      { "x-webhook-signature": validSig, "x-webhook-timestamp": ts },
      secret,
      { nowMs }
    ),
    false
  );

  // Stale timestamp (>5 min) rejected (replay protection)
  assert.equal(
    verifyCashfreeWebhookSignature(
      rawBody,
      { "x-webhook-signature": validSig, "x-webhook-timestamp": ts },
      secret,
      { nowMs: nowMs + 10 * 60 * 1000 }
    ),
    false
  );

  // Missing secret fails closed
  assert.equal(
    verifyCashfreeWebhookSignature(
      rawBody,
      { "x-webhook-signature": validSig, "x-webhook-timestamp": ts },
      "",
      { nowMs }
    ),
    false
  );
});

test("assertCtaUrlNotBlocked rejects dangerous URI schemes and internal/cloud-metadata/private IP ranges while allowing public URLs", async () => {
  await assert.rejects(
    () => automationService.assertCtaUrlNotBlocked("javascript:alert(1)"),
    /must use http:\/\/ or https:\/\//i
  );
  await assert.rejects(
    () => automationService.assertCtaUrlNotBlocked("data:text/html,<script>alert(1)</script>"),
    /must use http:\/\/ or https:\/\//i
  );

  const blockedHosts = [
    "http://localhost:3000/secret",
    "http://127.0.0.1/admin",
    "http://0.0.0.1/",
    "http://10.0.0.5/internal",
    "http://100.64.0.1/cgnat",
    "http://169.254.169.254/latest/meta-data/",
    "http://172.16.0.10/private",
    "http://192.168.1.1/router",
    "http://[::1]/loopback",
    "http://[fc00::1]/ula",
    "http://[fd12:3456::1]/ula",
    "http://[fe80::1]/link-local",
    "http://[::ffff:127.0.0.1]/mapped-loopback",
    "http://[::ffff:10.0.0.1]/mapped-private",
  ];

  for (const url of blockedHosts) {
    await assert.rejects(
      () => automationService.assertCtaUrlNotBlocked(url),
      /public internet domain/i,
      `Expected SSRF guard to block ${url}`
    );
  }

  // Public URLs continue to pass
  await automationService.assertCtaUrlNotBlocked("https://reachwave.in/pricing");
  await automationService.assertCtaUrlNotBlocked("http://example.com/offer");
});
