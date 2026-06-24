import { Router } from "express";
import { auditController } from "./audit.controller";
import { authorize } from "../../middleware/authorize.middleware";

/**
 * Audit log routes — mounted for both consoles. Revert is gated by
 * `auditLogs:manage`, which only the Owner / Super Admin roles hold.
 */
export function buildAuditRouter(): Router {
  const router = Router();
  router.get("/", authorize("auditLogs:read"), auditController.list);
  router.get("/:id", authorize("auditLogs:read"), auditController.get);
  router.post("/:id/revert", authorize("auditLogs:manage"), auditController.revert);
  return router;
}
