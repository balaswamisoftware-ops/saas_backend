import { Router, Response } from "express";
import { dashboardService } from "./dashboard.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";

export function dashboardRouter(scope: "platform" | "tenant"): Router {
  const router = Router();
  router.get(
    "/stats",
    asyncHandler(async (req: AuthRequest, res: Response) => {
      if (scope === "platform") {
        return ApiResponse.ok(res, await dashboardService.platform());
      }
      if (!req.tenantId) throw ApiError.badRequest("Tenant context required");
      return ApiResponse.ok(res, await dashboardService.tenant(req.tenantId));
    })
  );

  router.get(
    "/reports",
    asyncHandler(async (req: AuthRequest, res: Response) => {
      if (scope !== "tenant" || !req.tenantId) throw ApiError.badRequest("Tenant context required");
      return ApiResponse.ok(res, await dashboardService.tenantReports(req.tenantId));
    })
  );

  router.get(
    "/reports/by-user",
    asyncHandler(async (req: AuthRequest, res: Response) => {
      if (scope !== "tenant" || !req.tenantId) throw ApiError.badRequest("Tenant context required");
      const { from, to } = req.query as { from?: string; to?: string };
      return ApiResponse.ok(res, await dashboardService.tenantReportsByUser(req.tenantId, { from, to }));
    })
  );
  return router;
}
