import { Router } from "express";
import { tenantController } from "./tenant.controller";
import { authenticate } from "../../middleware/authenticate.middleware";
import { authorize, requireScope } from "../../middleware/authorize.middleware";
import { validate } from "../../middleware/validate.middleware";
import { createTenantSchema, updateTenantSchema } from "./tenant.validation";

const router = Router();

// All tenant management is platform-scoped (SaaS console).
router.use(authenticate, requireScope("platform"));

router.get("/", authorize("tenants:read"), tenantController.list);
router.get("/stats", authorize("tenants:read"), tenantController.stats);
router.get("/:id", authorize("tenants:read"), tenantController.get);
router.post("/", authorize("tenants:create"), validate(createTenantSchema), tenantController.create);
router.patch("/:id", authorize("tenants:update"), validate(updateTenantSchema), tenantController.update);
router.delete("/:id", authorize("tenants:delete"), tenantController.remove);

export default router;
