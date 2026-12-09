import { Router } from "express";
import { requireUser } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/admin.middleware.js";
import { validateBody } from "../schemas/automation.schema.js";
import {
  addBlockedDomainSchema,
  createAdminCouponSchema,
  createDataDeletionSchema,
  toggleAdminRuleSchema,
  updateAdminSettingSchema,
  updateAdminTicketSchema,
  updateAdminUserSchema,
} from "../schemas/admin.schema.js";
import {
  addBlockedDomain,
  createAdminCoupon,
  createAdminDeletionRequest,
  getAdminAutomations,
  getAdminBilling,
  getAdminOverview,
  getAdminSecurity,
  getAdminSupport,
  getAdminSystem,
  getAdminUsers,
  inspectAdminUser,
  pruneOldLocks,
  purgeAdminDeletionRequest,
  removeBlockedDomain,
  toggleAdminRule,
  updateAdminSetting,
  updateAdminTicket,
  updateAdminUser,
} from "../controllers/admin.controller.js";

const adminRouter = Router();

// Every /api/admin/* route requires verified Clerk user + strict 2-person ADMIN_CLERK_IDS allowlist
adminRouter.use(requireUser, requireAdmin);

adminRouter.get("/overview", getAdminOverview);
adminRouter.get("/users", getAdminUsers);
adminRouter.get("/users/:id/inspect", inspectAdminUser);
adminRouter.patch("/users/:id", validateBody(updateAdminUserSchema), updateAdminUser);

adminRouter.get("/billing", getAdminBilling);
adminRouter.post("/billing/coupons", validateBody(createAdminCouponSchema), createAdminCoupon);

adminRouter.get("/automations", getAdminAutomations);
adminRouter.patch("/automations/:id", validateBody(toggleAdminRuleSchema), toggleAdminRule);

adminRouter.get("/support", getAdminSupport);
adminRouter.patch("/support/:id", validateBody(updateAdminTicketSchema), updateAdminTicket);

adminRouter.get("/security", getAdminSecurity);
adminRouter.post("/security/domains", validateBody(addBlockedDomainSchema), addBlockedDomain);
adminRouter.delete("/security/domains/:id", removeBlockedDomain);
adminRouter.post(
  "/security/deletions",
  validateBody(createDataDeletionSchema),
  createAdminDeletionRequest
);
adminRouter.post("/security/deletions/:id/purge", purgeAdminDeletionRequest);

adminRouter.get("/system", getAdminSystem);
adminRouter.put("/system/settings", validateBody(updateAdminSettingSchema), updateAdminSetting);
adminRouter.post("/system/prune-locks", pruneOldLocks);

export default adminRouter;
