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

export interface ClerkUserProfileInput {
  clerkId: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
}

export class WebhookService {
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
   * Shared idempotent Clerk profile upsert used by both Svix webhooks and auth auto-provisioning.
   */
  static async upsertUserProfile(input: ClerkUserProfileInput) {
    const profileFields = {
      email: input.email,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      imageUrl: input.imageUrl ?? null,
    };

    try {
      return await prisma.user.upsert({
        where: { clerkId: input.clerkId },
        update: profileFields,
        create: {
          clerkId: input.clerkId,
          ...profileFields,
        },
      });
    } catch (err: any) {
      // Handle user recreating their Clerk account with the same verified email before user.deleted arrived
      if (err?.code === "P2002") {
        const existingByEmail = await prisma.user.findUnique({
          where: { email: input.email },
          select: { id: true },
        });
        if (existingByEmail) {
          return await prisma.user.update({
            where: { id: existingByEmail.id },
            data: {
              clerkId: input.clerkId,
              ...profileFields,
            },
          });
        }
      }
      throw err;
    }
  }

  static async handleUserCreated(data: ClerkUserWebhookData) {
    const email = this.extractPrimaryEmail(data);
    if (!email) {
      throw new Error(`Cannot create user record: missing email for Clerk user ${data.id}`);
    }

    return await this.upsertUserProfile({
      clerkId: data.id,
      email,
      firstName: data.first_name,
      lastName: data.last_name,
      imageUrl: data.image_url,
    });
  }

  static async handleUserUpdated(data: ClerkUserWebhookData) {
    const email = this.extractPrimaryEmail(data);
    if (!email) {
      throw new Error(`Cannot update user record: missing email for Clerk user ${data.id}`);
    }

    return await this.upsertUserProfile({
      clerkId: data.id,
      email,
      firstName: data.first_name,
      lastName: data.last_name,
      imageUrl: data.image_url,
    });
  }

  static async handleUserDeleted(data: ClerkDeletedUserData) {
    if (!data.id) {
      throw new Error("Cannot delete user: missing user id in webhook data");
    }

    return await prisma.user.deleteMany({
      where: { clerkId: data.id },
    });
  }
}
