process.env.NODE_ENV = "test";

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { Webhook } from "svix";
import { verifyWebhookSignature } from "./middleware/webhook.middleware.js";
import { WebhookService } from "./services/webhook.service.js";
import { prisma } from "./lib/prisma.js";
import app from "./server.js";
import type { Server } from "node:http";

const TEST_SECRET = "whsec_52b220e6f966d5bfb9845da4e7f8e8c14d9b6260f85b8faed48f95c1a7905101";

describe("Clerk Webhook Verification", () => {
  const wh = new Webhook(TEST_SECRET);

  it("should successfully verify a valid Svix signature and return parsed event", () => {
    const payload = JSON.stringify({
      type: "user.created",
      data: {
        id: "user_test_verify_123",
        email_addresses: [{ id: "email_1", email_address: "verify@looply.internal" }],
        first_name: "Alice",
        last_name: "Smith",
      },
    });

    const msgId = "msg_valid_123";
    const timestamp = new Date();
    const signature = wh.sign(msgId, timestamp, payload);

    const headers = {
      "svix-id": msgId,
      "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
      "svix-signature": signature,
    };

    const event = verifyWebhookSignature(payload, headers, TEST_SECRET);
    assert.equal(event.type, "user.created");
    assert.equal(event.data.id, "user_test_verify_123");
    assert.equal(event.data.first_name, "Alice");
  });

  it("should throw an error when required Svix headers are missing", () => {
    const payload = JSON.stringify({ type: "user.created", data: {} });

    assert.throws(
      () => {
        verifyWebhookSignature(payload, {}, TEST_SECRET);
      },
      /Missing required Svix headers/
    );
  });

  it("should throw an error when payload has been tampered with", () => {
    const originalPayload = JSON.stringify({ type: "user.created", data: { id: "user_1" } });
    const msgId = "msg_tamper_123";
    const timestamp = new Date();
    const signature = wh.sign(msgId, timestamp, originalPayload);

    const headers = {
      "svix-id": msgId,
      "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
      "svix-signature": signature,
    };

    const tamperedPayload = JSON.stringify({ type: "user.created", data: { id: "user_hacked" } });

    assert.throws(() => {
      verifyWebhookSignature(tamperedPayload, headers, TEST_SECRET);
    });
  });

  it("should throw an error when signature is invalid", () => {
    const payload = JSON.stringify({ type: "user.created", data: { id: "user_1" } });
    const headers = {
      "svix-id": "msg_bad_sig",
      "svix-timestamp": Math.floor(Date.now() / 1000).toString(),
      "svix-signature": "v1,invalid_signature_here",
    };

    assert.throws(() => {
      verifyWebhookSignature(payload, headers, TEST_SECRET);
    });
  });
});

describe("WebhookService Event Handling with PostgreSQL", () => {
  const testClerkId = "user_svc_test_" + Date.now();
  const testEmail = `svc_${Date.now()}@looply.internal`;

  after(async () => {
    // Clean up test user
    await prisma.user.deleteMany({
      where: { clerkId: testClerkId },
    });
  });

  it("should handle user.created and store the user with Clerk ID", async () => {
    const user = await WebhookService.handleUserCreated({
      id: testClerkId,
      email_addresses: [{ id: "email_1", email_address: testEmail }],
      primary_email_address_id: "email_1",
      first_name: "Jane",
      last_name: "Doe",
      image_url: "https://example.com/avatar.png",
    });

    assert.ok(user.id);
    assert.equal(user.clerkId, testClerkId);
    assert.equal(user.email, testEmail);
    assert.equal(user.firstName, "Jane");
    assert.equal(user.lastName, "Doe");
    assert.equal(user.imageUrl, "https://example.com/avatar.png");
  });

  it("should be idempotent when handling repeated user.created events", async () => {
    const user = await WebhookService.handleUserCreated({
      id: testClerkId,
      email_addresses: [{ id: "email_1", email_address: testEmail }],
      primary_email_address_id: "email_1",
      first_name: "Jane",
      last_name: "Doe",
    });

    assert.equal(user.clerkId, testClerkId);
    const count = await prisma.user.count({ where: { clerkId: testClerkId } });
    assert.equal(count, 1);
  });

  it("should handle user.updated and synchronize profile fields", async () => {
    const updatedEmail = `updated_${Date.now()}@looply.internal`;
    const user = await WebhookService.handleUserUpdated({
      id: testClerkId,
      email_addresses: [{ id: "email_2", email_address: updatedEmail }],
      primary_email_address_id: "email_2",
      first_name: "Janet",
      last_name: "Smith",
      image_url: "https://example.com/new_avatar.png",
    });

    assert.equal(user.clerkId, testClerkId);
    assert.equal(user.email, updatedEmail);
    assert.equal(user.firstName, "Janet");
    assert.equal(user.lastName, "Smith");
    assert.equal(user.imageUrl, "https://example.com/new_avatar.png");
  });

  it("should handle user.deleted safely and idempotently", async () => {
    const deleteResult = await WebhookService.handleUserDeleted({ id: testClerkId });
    assert.equal(deleteResult.count, 1);

    const found = await prisma.user.findUnique({ where: { clerkId: testClerkId } });
    assert.equal(found, null);

    // Repeated delete should not throw
    const repeatResult = await WebhookService.handleUserDeleted({ id: testClerkId });
    assert.equal(repeatResult.count, 0);
  });
});

describe("End-to-End Webhook HTTP Endpoint (/api/webhooks)", () => {
  let server: Server;
  const port = 54321;
  const baseUrl = `http://localhost:${port}`;
  const testClerkId = "user_e2e_" + Date.now();
  const testEmail = `e2e_${Date.now()}@looply.internal`;
  const wh = new Webhook(TEST_SECRET);

  before(async () => {
    process.env.CLERK_WEBHOOK_SIGNING_SECRET = TEST_SECRET;
    await new Promise<void>((resolve) => {
      server = app.listen(port, () => resolve());
    });
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { clerkId: testClerkId } });
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
    setTimeout(() => process.exit(0), 200);
  });

  it("should reject webhook request missing Svix headers with 400", async () => {
    const res = await fetch(`${baseUrl}/api/webhooks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "user.created", data: {} }),
    });

    assert.equal(res.status, 400);
    const body = (await res.json()) as any;
    assert.equal(body.success, false);
  });

  it("should reject webhook request with invalid signature with 400", async () => {
    const res = await fetch(`${baseUrl}/api/webhooks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "svix-id": "msg_bad",
        "svix-timestamp": Math.floor(Date.now() / 1000).toString(),
        "svix-signature": "v1,invalid_sig",
      },
      body: JSON.stringify({ type: "user.created", data: {} }),
    });

    assert.equal(res.status, 400);
    const body = (await res.json()) as any;
    assert.equal(body.success, false);
  });

  it("should accept valid user.created webhook and persist user to DB", async () => {
    const payload = JSON.stringify({
      type: "user.created",
      data: {
        id: testClerkId,
        email_addresses: [{ id: "em_1", email_address: testEmail }],
        primary_email_address_id: "em_1",
        first_name: "E2E",
        last_name: "User",
      },
    });

    const msgId = "msg_e2e_create_" + Date.now();
    const timestamp = new Date();
    const signature = wh.sign(msgId, timestamp, payload);

    const res = await fetch(`${baseUrl}/api/webhooks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "svix-id": msgId,
        "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
        "svix-signature": signature,
      },
      body: payload,
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.success, true);

    const inDb = await prisma.user.findUnique({ where: { clerkId: testClerkId } });
    assert.ok(inDb);
    assert.equal(inDb.email, testEmail);
    assert.equal(inDb.firstName, "E2E");
  });

  it("should accept valid user.updated webhook and update user in DB", async () => {
    const updatedEmail = `e2e_updated_${Date.now()}@looply.internal`;
    const payload = JSON.stringify({
      type: "user.updated",
      data: {
        id: testClerkId,
        email_addresses: [{ id: "em_2", email_address: updatedEmail }],
        primary_email_address_id: "em_2",
        first_name: "E2E-Updated",
        last_name: "User-Updated",
      },
    });

    const msgId = "msg_e2e_update_" + Date.now();
    const timestamp = new Date();
    const signature = wh.sign(msgId, timestamp, payload);

    const res = await fetch(`${baseUrl}/api/webhooks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "svix-id": msgId,
        "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
        "svix-signature": signature,
      },
      body: payload,
    });

    assert.equal(res.status, 200);

    const inDb = await prisma.user.findUnique({ where: { clerkId: testClerkId } });
    assert.ok(inDb);
    assert.equal(inDb.email, updatedEmail);
    assert.equal(inDb.firstName, "E2E-Updated");
  });

  it("should accept valid user.deleted webhook and remove user from DB", async () => {
    const payload = JSON.stringify({
      type: "user.deleted",
      data: {
        id: testClerkId,
        deleted: true,
      },
    });

    const msgId = "msg_e2e_delete_" + Date.now();
    const timestamp = new Date();
    const signature = wh.sign(msgId, timestamp, payload);

    const res = await fetch(`${baseUrl}/api/webhooks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "svix-id": msgId,
        "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
        "svix-signature": signature,
      },
      body: payload,
    });

    assert.equal(res.status, 200);

    const inDb = await prisma.user.findUnique({ where: { clerkId: testClerkId } });
    assert.equal(inDb, null);
  });
});
