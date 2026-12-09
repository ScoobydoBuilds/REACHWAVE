import { z } from "zod";

export const ALLOWED_SYSTEM_SETTING_KEYS = [
  "pauseOutboundDms",
  "maintenanceMode",
  "allowNewIgConnections",
  "broadcastBanner",
  "alertWebhookUrl",
] as const;

const BOOLEAN_SETTING_KEYS = new Set<string>([
  "pauseOutboundDms",
  "maintenanceMode",
  "allowNewIgConnections",
]);

export function normalizeDomainInput(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).hostname.toLowerCase().replace(/^\.+|\.+$/g, "");
    } catch {
      return "";
    }
  }

  return trimmed.replace(/^\.+|\.+$/g, "");
}

const DOMAIN_REGEX =
  /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const updateAdminUserSchema = z
  .object({
    isSuspended: z.boolean().optional(),
    planTier: z.enum(["STARTER", "PRO"]).optional(),
  })
  .strict()
  .refine((data) => data.isSuspended !== undefined || data.planTier !== undefined, {
    message: "Provide at least one of isSuspended or planTier",
  });

export const createAdminCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Coupon code must be at least 2 characters")
      .max(32, "Coupon code cannot exceed 32 characters")
      .regex(/^[A-Za-z0-9_-]+$/, "Coupon code may only contain letters, numbers, _ or -")
      .transform((val) => val.toUpperCase()),
    discountLabel: z
      .string()
      .trim()
      .min(1, "Discount label cannot be empty")
      .max(60, "Discount label cannot exceed 60 characters")
      .default("50% OFF"),
    percentOff: z
      .number()
      .int("percentOff must be an integer")
      .min(1, "percentOff must be between 1 and 100")
      .max(100, "percentOff must be between 1 and 100")
      .default(50),
    maxUses: z
      .number()
      .int("maxUses must be an integer")
      .min(1, "maxUses must be at least 1")
      .max(100000, "maxUses cannot exceed 100,000")
      .default(100),
  })
  .strict();

export const toggleAdminRuleSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const updateAdminTicketSchema = z
  .object({
    status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
    adminReply: z.string().trim().max(4000, "Reply cannot exceed 4000 characters").optional(),
  })
  .strict()
  .refine((data) => data.status !== undefined || data.adminReply !== undefined, {
    message: "Provide status or adminReply",
  });

export const addBlockedDomainSchema = z
  .object({
    domain: z
      .string()
      .trim()
      .min(1, "Domain is required")
      .max(253, "Domain cannot exceed 253 characters")
      .transform(normalizeDomainInput)
      .refine((val) => DOMAIN_REGEX.test(val), {
        message: "Enter a valid domain hostname (e.g. spam-links.xyz)",
      }),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const createDataDeletionSchema = z
  .object({
    targetHandle: z
      .string()
      .trim()
      .min(1, "Instagram handle or email is required")
      .max(120, "Handle cannot exceed 120 characters")
      .transform((val) => val.replace(/^@+/, "").trim()),
  })
  .strict();

export const updateAdminSettingSchema = z
  .object({
    key: z.enum(ALLOWED_SYSTEM_SETTING_KEYS),
    value: z.string().max(1000, "Setting value cannot exceed 1000 characters"),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (BOOLEAN_SETTING_KEYS.has(data.key) && data.value !== "true" && data.value !== "false") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: `Setting "${data.key}" requires string "true" or "false"`,
      });
    }
  });
