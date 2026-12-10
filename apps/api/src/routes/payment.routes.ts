import { Router } from "express";
import { requireUser } from "../middleware/auth.middleware.js";
import { rejectWhenMaintenanceMode } from "../middleware/maintenance.middleware.js";
import { validateBody } from "../schemas/automation.schema.js";
import {
  createOrderSchema,
  createRazorpayOrder,
  verifyPaymentSchema,
  verifyRazorpayPayment,
} from "../controllers/payment.controller.js";

const paymentRouter = Router();

paymentRouter.post(
  "/create-order",
  requireUser,
  rejectWhenMaintenanceMode,
  validateBody(createOrderSchema),
  createRazorpayOrder
);

paymentRouter.post(
  "/verify-payment",
  requireUser,
  validateBody(verifyPaymentSchema),
  verifyRazorpayPayment
);

export default paymentRouter;
