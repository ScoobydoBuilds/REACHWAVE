import { z } from "zod";
import type { Request, Response, NextFunction } from "express";

const optionalCtaLabelSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .trim()
    .min(1, "CTA button label cannot be empty")
    .max(20, "CTA button label cannot exceed 20 characters (Meta limit)")
    .nullable()
    .optional(),
);

const optionalCtaUrlSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .trim()
    .url("CTA destination URL must be a valid URL (e.g. https://example.com)")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "CTA destination URL must start with http:// or https://",
    )
    .max(500, "CTA destination URL cannot exceed 500 characters")
    .nullable()
    .optional(),
);

export const createAutomationSchema = z
  .object({
    instagramAccountId: z
      .string()
      .uuid("Invalid Instagram Account ID: must be a valid UUID"),
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must not exceed 100 characters"),
    targetType: z
      .enum(["ALL_POSTS", "SPECIFIC_POSTS"])
      .default("ALL_POSTS"),
    targetPostIds: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Post ID cannot be empty")
          .max(120, "Post ID cannot exceed 120 characters")
      )
      .max(100, "Cannot target more than 100 posts per rule")
      .default([]),
    matchType: z
      .enum(["EXACT", "CONTAINS_WORD", "CONTAINS_SUBSTRING", "ANY_COMMENT"])
      .default("CONTAINS_WORD"),
    keywords: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Keyword cannot be empty")
          .max(64, "Keyword cannot exceed 64 characters")
      )
      .max(50, "Cannot configure more than 50 keywords per rule")
      .default([]),
    excludeKeywords: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Exclude keyword cannot be empty")
          .max(64, "Exclude keyword cannot exceed 64 characters")
      )
      .max(50, "Cannot configure more than 50 exclude keywords per rule")
      .default([]),
    caseSensitive: z.boolean().default(false),
    priority: z
      .number()
      .int("Priority must be an integer")
      .min(0, "Priority cannot be negative")
      .max(100, "Priority cannot exceed 100")
      .default(0),
    userCooldownMinutes: z
      .number()
      .int("Cooldown must be an integer")
      .min(1, "Cooldown must be at least 1 minute")
      .max(43200, "Cooldown cannot exceed 30 days (43,200 minutes)")
      .nullable()
      .optional(),
    dmMessageTemplate: z
      .string()
      .trim()
      .min(1, "DM message template is required")
      .max(1000, "DM message template cannot exceed 1000 characters"),
    dmCtaLabel: optionalCtaLabelSchema,
    dmCtaUrl: optionalCtaUrlSchema,
    publicReplyTemplate: z
      .string()
      .trim()
      .max(500, "Public reply template cannot exceed 500 characters")
      .nullable()
      .optional(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => {
      if (data.targetType === "SPECIFIC_POSTS" && data.targetPostIds.length === 0) {
        return false;
      }
      return true;
    },
    {
      message: "targetPostIds must contain at least one post ID when targetType is SPECIFIC_POSTS",
      path: ["targetPostIds"],
    }
  )
  .refine(
    (data) => {
      if (data.matchType !== "ANY_COMMENT" && data.keywords.length === 0) {
        return false;
      }
      return true;
    },
    {
      message: "At least one keyword is required unless matchType is ANY_COMMENT",
      path: ["keywords"],
    }
  )
  .refine(
    (data) => Boolean(data.dmCtaLabel) === Boolean(data.dmCtaUrl),
    {
      message: "Provide both CTA button label and destination URL together",
      path: ["dmCtaUrl"],
    }
  );

export const updateAutomationSchema = z
  .object({
    instagramAccountId: z
      .string()
      .uuid("Invalid Instagram Account ID: must be a valid UUID")
      .optional(),
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must not exceed 100 characters")
      .optional(),
    targetType: z.enum(["ALL_POSTS", "SPECIFIC_POSTS"]).optional(),
    targetPostIds: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Post ID cannot be empty")
          .max(120, "Post ID cannot exceed 120 characters")
      )
      .max(100, "Cannot target more than 100 posts per rule")
      .optional(),
    matchType: z
      .enum(["EXACT", "CONTAINS_WORD", "CONTAINS_SUBSTRING", "ANY_COMMENT"])
      .optional(),
    keywords: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Keyword cannot be empty")
          .max(64, "Keyword cannot exceed 64 characters")
      )
      .max(50, "Cannot configure more than 50 keywords per rule")
      .optional(),
    excludeKeywords: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Exclude keyword cannot be empty")
          .max(64, "Exclude keyword cannot exceed 64 characters")
      )
      .max(50, "Cannot configure more than 50 exclude keywords per rule")
      .optional(),
    caseSensitive: z.boolean().optional(),
    priority: z
      .number()
      .int("Priority must be an integer")
      .min(0, "Priority cannot be negative")
      .max(100, "Priority cannot exceed 100")
      .optional(),
    userCooldownMinutes: z
      .number()
      .int("Cooldown must be an integer")
      .min(1, "Cooldown must be at least 1 minute")
      .max(43200, "Cooldown cannot exceed 30 days")
      .nullable()
      .optional(),
    dmMessageTemplate: z
      .string()
      .trim()
      .min(1, "DM message template is required")
      .max(1000, "DM message template cannot exceed 1000 characters")
      .optional(),
    dmCtaLabel: optionalCtaLabelSchema,
    dmCtaUrl: optionalCtaUrlSchema,
    publicReplyTemplate: z
      .string()
      .trim()
      .max(500, "Public reply template cannot exceed 500 characters")
      .nullable()
      .optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.targetType === "SPECIFIC_POSTS" && data.targetPostIds && data.targetPostIds.length === 0) {
        return false;
      }
      return true;
    },
    {
      message: "targetPostIds must contain at least one post ID when targetType is SPECIFIC_POSTS",
      path: ["targetPostIds"],
    }
  )
  .refine(
    (data) => {
      if (data.matchType && data.matchType !== "ANY_COMMENT" && data.keywords && data.keywords.length === 0) {
        return false;
      }
      return true;
    },
    {
      message: "At least one keyword is required unless matchType is ANY_COMMENT",
      path: ["keywords"],
    }
  );

export const updateStatusSchema = z.object({
  isActive: z.boolean({
    message: "isActive is required and must be a boolean",
  }),
});

export const simulateAutomationSchema = z.object({
  instagramAccountId: z
    .string()
    .uuid("Invalid Instagram Account ID: must be a valid UUID"),
  commentText: z
    .string()
    .trim()
    .min(1, "Sample comment text is required")
    .max(2200, "Comment text must not exceed 2200 characters"),
  mediaId: z
    .string()
    .trim()
    .max(120, "Media ID must not exceed 120 characters")
    .optional(),
  commenterUsername: z
    .string()
    .trim()
    .max(60, "Username must not exceed 60 characters")
    .optional(),
});

export type CreateAutomationInput = z.infer<typeof createAutomationSchema>;
export type UpdateAutomationInput = z.infer<typeof updateAutomationSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type SimulateAutomationInput = z.infer<typeof simulateAutomationSchema>;

/**
 * Express middleware helper that validates req.body against a Zod schema.
 */
export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: "Validation failed",
        details: result.error.issues.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        })),
      });
      return;
    }

    req.body = result.data;
    next();
  };
}
