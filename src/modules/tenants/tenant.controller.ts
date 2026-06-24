import { Response } from "express";
import { tenantService } from "./tenant.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";

export const tenantController = {
  list: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await tenantService.list(req.query, {});
    return ApiResponse.paginated(res, result.items, result.meta);
  }),

  stats: asyncHandler(async (_req: AuthRequest, res: Response) => {
    return ApiResponse.ok(res, await tenantService.stats());
  }),

  get: asyncHandler(async (req: AuthRequest, res: Response) => {
    return ApiResponse.ok(res, await tenantService.getById(req.params.id, {}));
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await tenantService.createWithOwner(req.body);
    await recordAudit({
      ...auditActorFromReq(req),
      scope: "platform",
      tenantId: null,
      module: "tenants",
      action: "create",
      targetType: "tenant",
      targetId: result.tenant._id.toString(),
      targetLabel: result.tenant.name,
      after: result.tenant.toJSON(),
    });
    return ApiResponse.created(res, result, "Tenant created with owner account");
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const before = (await tenantService.getById(req.params.id, {})).toJSON();
    const tenant = await tenantService.update(req.params.id, req.body, {});
    await recordAudit({
      ...auditActorFromReq(req),
      scope: "platform",
      tenantId: null,
      module: "tenants",
      action: "update",
      targetType: "tenant",
      targetId: tenant._id.toString(),
      targetLabel: tenant.name,
      before,
      after: tenant.toJSON(),
    });
    return ApiResponse.ok(res, tenant, "Tenant updated");
  }),

  remove: asyncHandler(async (req: AuthRequest, res: Response) => {
    const tenant = await tenantService.remove(req.params.id, {});
    await recordAudit({
      ...auditActorFromReq(req),
      scope: "platform",
      tenantId: null,
      module: "tenants",
      action: "delete",
      targetType: "tenant",
      targetId: req.params.id,
      targetLabel: tenant.name,
      before: tenant.toJSON(),
    });
    return ApiResponse.ok(res, { id: req.params.id }, "Tenant removed");
  }),
};
