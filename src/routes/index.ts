import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes";
import tenantRoutes from "../modules/tenants/tenant.routes";
import { buildUserRouter } from "../modules/users/user.routes";
import { buildRoleRouter } from "../modules/roles/role.routes";
import { buildAuditRouter } from "../modules/audit/audit.routes";
import { buildCrmRouter } from "../modules/crm/crm.routes";
import { buildSettingsRouter } from "../modules/settings/settings.routes";
import { authenticate } from "../middleware/authenticate.middleware";
import { requireScope } from "../middleware/authorize.middleware";
import { tenantContext } from "../middleware/tenantContext.middleware";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes";

const router = Router();

/* ── Auth ────────────────────────────────────────────────────────────── */
router.use("/auth", authRoutes);

/* ── Platform (SaaS console) ─────────────────────────────────────────── */
router.use("/tenants", tenantRoutes);

const platform = Router();
platform.use(authenticate, requireScope("platform"));
platform.use("/employees", buildUserRouter());
platform.use("/roles", buildRoleRouter());
platform.use("/audit-logs", buildAuditRouter());
platform.use("/dashboard", dashboardRouter("platform"));
router.use("/platform", platform);

/* ── Tenant workspace (mirrors the frontend `[slug]` routes) ─────────── */
const tenant = Router({ mergeParams: true });
tenant.use(authenticate, tenantContext);
tenant.use(buildCrmRouter());
tenant.use("/employees", buildUserRouter());
tenant.use("/roles", buildRoleRouter());
tenant.use("/audit-logs", buildAuditRouter());
tenant.use("/settings", buildSettingsRouter());
tenant.use("/dashboard", dashboardRouter("tenant"));
router.use("/t/:slug", tenant);

export default router;
