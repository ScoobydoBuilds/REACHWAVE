import { prisma } from "../lib/prisma.js";

export interface ClerkEmailAddress {
  id: string;
  email_address: string;
}

export interface ClerkUserWebhookData {
  id: string;
  email_addresses?: ClerkEmailAddress[];
  primary_email_address_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  image_url?: string | null;
  [key: string]: any;
}

export interface ClerkDeletedUserData {
  id?: string;
  deleted?: boolean;
  [key: string]: any;
}

export class WebhookService {
  /**
   * Helper to extract the user's primary email address
   */
  static extractPrimaryEmail(data: ClerkUserWebhookData): string | null {
    if (!data.email_addresses || data.email_addresses.length === 0) {
      return null;
    }
    const primary = data.email_addresses.find(
      (e) => e.id === data.primary_email_address_id
    );
    return primary ? primary.email_address : data.email_addresses[0].email_address;
  }

  /**
   * Handles user.created:
   * Safely and idempotently stores the Clerk user ID and profile information.
   * Uses upsert to guard against retries or replayed webhooks.
   */
  static async handleUserCreated(data: ClerkUserWebhookData) {
    const email = this.extractPrimaryEmail(data);
    if (!email) {
      throw new Error(`Cannot create user record: missing email for Clerk user ${data.id}`);
    }

    return await prisma.user.upsert({
      where: { clerkId: data.id },
      update: {
        email,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        imageUrl: data.image_url ?? null,
      },
      create: {
        clerkId: data.id,
        email,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        imageUrl: data.image_url ?? null,
      },
    });
  }

  /**
   * Handles user.updated:
   * Synchronizes relevant profile fields (email, names, imageUrl) from Clerk.
   */
  static async handleUserUpdated(data: ClerkUserWebhookData) {
    const email = this.extractPrimaryEmail(data);
    if (!email) {
      throw new Error(`Cannot update user record: missing email for Clerk user ${data.id}`);
    }

    return await prisma.user.upsert({
      where: { clerkId: data.id },
      update: {
        email,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        imageUrl: data.image_url ?? null,
      },
      create: {
        clerkId: data.id,
        email,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        imageUrl: data.image_url ?? null,
      },
    });
  }

  /**
   * Handles user.deleted:
   * Safely deletes the user record from PostgreSQL by clerkId.
   * deleteMany ensures idempotency and does not throw if the record was already deleted.
   */
  static async handleUserDeleted(data: ClerkDeletedUserData) {
    if (!data.id) {
      throw new Error("Cannot delete user: missing user id in webhook data");
    }

    return await prisma.user.deleteMany({
      where: { clerkId: data.id },
    });
  }
}
