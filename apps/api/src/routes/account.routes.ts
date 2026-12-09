import { Router } from "express";
import { requireUser } from "../middleware/auth.middleware.js";
import { rejectWhenMaintenanceMode } from "../middleware/maintenance.middleware.js";
import { validateBody } from "../schemas/automation.schema.js";
import {
  getAccountStatus,
  redeemCoupon,
  redeemCouponSchema,
} from "../controllers/account.controller.js";

const accountRouter = Router();

accountRouter.use(requireUser);

accountRouter.get("/status", getAccountStatus);
accountRouter.post(
  "/redeem-coupon",
  rejectWhenMaintenanceMode,
  validateBody(redeemCouponSchema),
  redeemCoupon
);

export default accountRouter;
