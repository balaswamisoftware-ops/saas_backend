import { Response, NextFunction } from "express";
import { AuthRequest, AuthUser } from "../types/auth";
import { verifyAccessToken } from "../utils/jwt";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import { User } from "../models/User.model";
import { Role } from "../models/Role.model";

/**
 * Verifies the Bearer access token, loads the user + role, and attaches a
 * fully-resolved `AuthUser` (including effective permissions) to the request.
 */
export const authenticate = asyncHandler(
  async (req: AuthRequest, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Missing or malformed Authorization header");
    }
    const token = header.slice(7);

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw ApiError.unauthorized("Invalid or expired access token");
    }
    if (payload.type !== "access") throw ApiError.unauthorized("Invalid token type");

    const user = await User.findById(payload.sub);
    if (!user) throw ApiError.unauthorized("Account no longer exists");
    if (user.status !== "active") throw ApiError.forbidden("Account is not active");

    const role = await Role.findById(user.roleId);
    if (!role) throw ApiError.forbidden("Assigned role not found");

    const authUser: AuthUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      scope: user.scope,
      tenantId: user.tenantId ? user.tenantId.toString() : undefined,
      roleId: role._id.toString(),
      roleKey: role.key,
      permissions: role.permissions,
      canImpersonate: role.canImpersonate,
    };

    req.user = authUser;
    // Default tenant context = the user's own tenant (overridable by tenantContext).
    if (authUser.tenantId) req.tenantId = authUser.tenantId;

    next();
  }
);
