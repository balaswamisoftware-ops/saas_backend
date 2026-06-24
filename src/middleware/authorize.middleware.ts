import { Response, NextFunction } from "express";
import { AuthRequest, AuthUser } from "../types/auth";
import { ApiError } from "../utils/ApiError";
import { WILDCARD } from "../constants/permissions";
import { Scope } from "../types/common";

/** Does the principal hold a given `module:action` permission? */
export function hasPermission(user: AuthUser, permission: string): boolean {
  const perms = user.permissions;
  if (perms.includes(WILDCARD)) return true;
  if (perms.includes(permission)) return true;
  const [module] = permission.split(":");
  return perms.includes(`${module}:${WILDCARD}`);
}

/**
 * RBAC guard. Requires the authenticated user to hold every listed permission.
 *   router.post("/", authorize("devotees:create"), handler)
 */
export function authorize(...required: string[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    const missing = required.filter((p) => !hasPermission(req.user!, p));
    if (missing.length) {
      return next(ApiError.forbidden(`Missing permission(s): ${missing.join(", ")}`));
    }
    next();
  };
}

/** Restricts a route to a console scope (platform vs tenant). */
export function requireScope(scope: Scope) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (req.user.scope !== scope) {
      return next(ApiError.forbidden(`This endpoint requires ${scope} scope`));
    }
    next();
  };
}
