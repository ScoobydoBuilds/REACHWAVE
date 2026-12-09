import { Router } from "express";
import { requireUser } from "../middleware/auth.middleware.js";
import { validateBody } from "../schemas/automation.schema.js";
import {
  createSupportTicketSchema,
  createUserSupportTicket,
  listUserSupportTickets,
} from "../controllers/support.controller.js";

const supportRouter = Router();

supportRouter.use(requireUser);

supportRouter.get("/", listUserSupportTickets);
supportRouter.post("/", validateBody(createSupportTicketSchema), createUserSupportTicket);

export default supportRouter;
