import { z } from "zod";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { sendServerError } from "../lib/http-error.js";

export const createSupportTicketSchema = z
  .object({
    subject: z
      .string()
      .trim()
      .min(3, "Subject must be at least 3 characters")
      .max(160, "Subject cannot exceed 160 characters"),
    message: z
      .string()
      .trim()
      .min(10, "Please describe the issue in at least 10 characters")
      .max(4000, "Message cannot exceed 4000 characters"),
    category: z.enum(["BILLING", "WEBHOOK", "BUG", "ABUSE", "FEATURE"]).default("WEBHOOK"),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  })
  .strict();

export async function listUserSupportTickets(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const tickets = await prisma.supportTicket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    sendServerError(res, "UserSupportList", "Failed to load support tickets", error);
  }
}

export async function createUserSupportTicket(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: "Unauthorized" });
      return;
    }

    const { subject, message, category, priority } = req.body as {
      subject: string;
      message: string;
      category: "BILLING" | "WEBHOOK" | "BUG" | "ABUSE" | "FEATURE";
      priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
    };

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: user.id,
        subject,
        message,
        category,
        priority,
      },
    });

    res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    sendServerError(res, "UserSupportCreate", "Failed to submit support ticket", error);
  }
}
