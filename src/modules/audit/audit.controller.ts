import { Response } from "express";
import { auditService } from "./audit.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";

const auditCtx = (req: AuthRequest) => ({
  scope: (req.tenantId ? "tenant" : "platform") as "tenant" | "platform",
  tenantId: req.tenantId,
});

export const auditController = {
  list: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await auditService.listLogs(req.query, auditCtx(req));
    return ApiResponse.paginated(res, result.items, result.meta);
  }),

  get: asyncHandler(async (req: AuthRequest, res: Response) => {
    return ApiResponse.ok(res, await auditService.getById(req.params.id, {}));
  }),

  revert: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const log = await auditService.revert(req.params.id, auditCtx(req), req.user);
    return ApiResponse.ok(res, log, "Change reverted");
  }),
};
