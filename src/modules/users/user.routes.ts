import { Router } from "express";
import { userController } from "./user.controller";
import { authorize } from "../../middleware/authorize.middleware";
import { validate } from "../../middleware/validate.middleware";
import { createUserSchema, updateUserSchema } from "./user.validation";

/**
 * Employee routes — mounted for both consoles (platform `/employees` and
 * tenant `/t/:slug/employees`). Scope is derived from `req.tenantId`.
 */
export function buildUserRouter(): Router {
  const router = Router();
  router.get("/", authorize("employees:read"), userController.list);
  router.get("/:id", authorize("employees:read"), userController.get);
  router.post("/", authorize("employees:create"), validate(createUserSchema), userController.create);
  router.patch("/:id", authorize("employees:update"), validate(updateUserSchema), userController.update);
  router.delete("/:id", authorize("employees:delete"), userController.remove);
  return router;
}
