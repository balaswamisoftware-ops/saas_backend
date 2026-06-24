import { Router } from "express";
import { roleController } from "./role.controller";
import { authorize } from "../../middleware/authorize.middleware";
import { validate } from "../../middleware/validate.middleware";
import { createRoleSchema, updateRoleSchema } from "./role.validation";

/**
 * Role routes are mounted in two places with identical handlers:
 *  - platform: `/roles`            (requires `authenticate`)
 *  - tenant:   `/t/:slug/roles`    (requires `authenticate` + `tenantContext`)
 * The controller resolves scope from `req.tenantId`, so one router serves both.
 */
export function buildRoleRouter(): Router {
  const router = Router();
  router.get("/catalog", authorize("roles:read"), roleController.catalog);
  router.get("/", authorize("roles:read"), roleController.list);
  router.get("/:id", authorize("roles:read"), roleController.get);
  router.post("/", authorize("roles:create"), validate(createRoleSchema), roleController.create);
  router.patch("/:id", authorize("roles:update"), validate(updateRoleSchema), roleController.update);
  router.delete("/:id", authorize("roles:delete"), roleController.remove);
  return router;
}
