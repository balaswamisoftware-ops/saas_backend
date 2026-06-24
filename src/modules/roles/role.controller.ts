import { Response } from "express";
import { roleService } from "./role.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";
import { TENANT_MODULES, PLATFORM_MODULES, ACTIONS } from "../../constants/permissions";

const ctxOf = (req: AuthRequest) => ({ tenantId: req.tenantId });

export const roleController = {
  /** Permission catalogue for building the role editor UI. */
  catalog: asyncHandler(async (req: AuthRequest, res: Response) => {
    const modules = req.tenantId ? TENANT_MODULES : PLATFORM_MODULES;
    return ApiResponse.ok(res, {
      modules: modules.map((m) => ({
        key: m,
        actions: ACTIONS.map((a) => ({ action: a, permission: `${m}:${a}` })),
      })),
      actions: ACTIONS,
    });
  }),

  list: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = req.tenantId
      ? await roleService.listForTenant(req.query, ctxOf(req))
      : await roleService.listForPlatform(req.query);
    return ApiResponse.paginated(res, result.items, result.meta);
  }),

  get: asyncHandler(async (req: AuthRequest, res: Response) => {
    return ApiResponse.ok(res, await roleService.getById(req.params.id, {}));
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const role = await roleService.createTenantRole(req.body, ctxOf(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "roles",
      action: "create",
      targetType: "role",
      targetId: role._id.toString(),
      targetLabel: role.name,
      after: role.toJSON(),
    });
    return ApiResponse.created(res, role, "Role created");
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const before = (await roleService.getById(req.params.id, {})).toJSON();
    const role = await roleService.updateRole(req.params.id, req.body, ctxOf(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "roles",
      action: "permission_change",
      targetType: "role",
      targetId: role._id.toString(),
      targetLabel: role.name,
      before,
      after: role.toJSON(),
    });
    return ApiResponse.ok(res, role, "Role updated");
  }),

  remove: asyncHandler(async (req: AuthRequest, res: Response) => {
    const before = (await roleService.getById(req.params.id, {})).toJSON();
    await roleService.deleteRole(req.params.id, ctxOf(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "roles",
      action: "delete",
      targetType: "role",
      targetId: req.params.id,
      before,
    });
    return ApiResponse.ok(res, { id: req.params.id }, "Role deleted");
  }),
};
