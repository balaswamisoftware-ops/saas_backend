import { Router } from "express";
import { settingsController } from "./settings.controller";
import { authorize } from "../../middleware/authorize.middleware";
import { validate } from "../../middleware/validate.middleware";
import { updateSettingsSchema } from "./settings.validation";

/** Tenant self-service organisation settings (mounted under `/t/:slug`). */
export function buildSettingsRouter(): Router {
  const router = Router();
  router.get("/", authorize("settings:read"), settingsController.get);
  router.patch("/", authorize("settings:update"), validate(updateSettingsSchema), settingsController.update);
  return router;
}
