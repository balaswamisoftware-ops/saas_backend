import { Response } from "express";
import { authService } from "./auth.service";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit } from "../../core/audit.recorder";

const meta = (req: AuthRequest) => ({ ip: req.ip, userAgent: req.headers["user-agent"] });

export const authController = {
  login: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.login(req.body, meta(req));
    await recordAudit({
      scope: result.user.scope,
      tenantId: result.user.tenantId,
      module: "auth",
      action: "login",
      actorId: result.user.id,
      actorName: result.user.name,
      actorEmail: result.user.email,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    return ApiResponse.ok(res, result, "Logged in");
  }),

  pinLogin: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.pinLogin(req.body, meta(req));
    await recordAudit({
      scope: "tenant",
      tenantId: result.user.tenantId,
      module: "auth",
      action: "login",
      actorId: result.user.id,
      actorName: result.user.name,
      actorEmail: result.user.email,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    return ApiResponse.ok(res, result, "Logged in");
  }),

  refresh: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.refresh(req.body.refreshToken, meta(req));
    return ApiResponse.ok(res, result, "Token refreshed");
  }),

  logout: asyncHandler(async (req: AuthRequest, res: Response) => {
    const token = req.body?.refreshToken;
    if (token) await authService.logout(token);
    if (req.user) {
      await recordAudit({
        scope: req.user.scope,
        tenantId: req.user.tenantId,
        module: "auth",
        action: "logout",
        actorId: req.user.id,
        actorName: req.user.name,
        actorEmail: req.user.email,
        ip: req.ip,
      });
    }
    return ApiResponse.ok(res, { success: true }, "Logged out");
  }),

  me: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const user = await authService.me(req.user.id);
    return ApiResponse.ok(res, user);
  }),

  changePassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
    return ApiResponse.ok(res, { success: true }, "Password updated");
  }),
};
