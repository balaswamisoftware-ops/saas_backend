import { Response } from "express";
import { userService, serializeUser } from "./user.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";
import { Scope } from "../../types/common";

const userCtx = (req: AuthRequest) => ({
  scope: (req.tenantId ? "tenant" : "platform") as Scope,
  tenantId: req.tenantId,
});

export const userController = {
  list: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await userService.listEmployees(req.query, userCtx(req));
    return ApiResponse.paginated(res, result.items, result.meta);
  }),

  get: asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await userService.getEmployee(req.params.id, userCtx(req));
    return ApiResponse.ok(res, await serializeUser(user));
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { user, temporaryPassword } = await userService.createEmployee(req.body, userCtx(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "employees",
      action: "create",
      targetType: "user",
      targetId: user._id.toString(),
      targetLabel: user.name,
      after: user.toJSON(),
    });
    return ApiResponse.created(res, { user: await serializeUser(user), temporaryPassword }, "Employee created");
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const before = (await userService.getEmployee(req.params.id, userCtx(req))).toJSON();
    const user = await userService.updateEmployee(req.params.id, req.body, userCtx(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "employees",
      action: "update",
      targetType: "user",
      targetId: user._id.toString(),
      targetLabel: user.name,
      before,
      after: user.toJSON(),
    });
    return ApiResponse.ok(res, await serializeUser(user), "Employee updated");
  }),

  remove: asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await userService.removeEmployee(req.params.id, userCtx(req));
    await recordAudit({
      ...auditActorFromReq(req),
      module: "employees",
      action: "delete",
      targetType: "user",
      targetId: req.params.id,
      targetLabel: user.name,
      before: user.toJSON(),
    });
    return ApiResponse.ok(res, { id: req.params.id }, "Employee removed");
  }),
};
