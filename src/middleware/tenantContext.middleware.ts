import { Response, NextFunction } from "express";
import { AuthRequest } from "../types/auth";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import { Tenant } from "../models/Tenant.model";

/**
 * Resolves the tenant for slug-scoped routes (`/t/:slug/...`, mirroring the
 * frontend's `[slug]` segment) and enforces access:
 *   - tenant users may only act within their own tenant
 *   - platform users need impersonation rights to enter a tenant
 * On success, `req.tenantId` / `req.tenantSlug` are set for downstream services.
 */
export const tenantContext = asyncHandler(
  async (req: AuthRequest, _res: Response, next: NextFunction) => {
    const slug = req.params.slug;
    if (!slug) throw ApiError.badRequest("Tenant slug is required");

    const tenant = await Tenant.findOne({ slug });
    if (!tenant) throw ApiError.notFound("Tenant not found");
    if (tenant.status === "suspended" || tenant.status === "archived") {
      throw ApiError.forbidden(`Tenant is ${tenant.status}`);
    }

    const user = req.user;
    if (!user) throw ApiError.unauthorized();

    const tenantId = tenant._id.toString();
    if (user.scope === "tenant") {
      if (user.tenantId !== tenantId) throw ApiError.forbidden("Cross-tenant access denied");
    } else if (!user.canImpersonate) {
      throw ApiError.forbidden("Not allowed to access tenant workspaces");
    }

    req.tenantId = tenantId;
    req.tenantSlug = tenant.slug;
    next();
  }
);
