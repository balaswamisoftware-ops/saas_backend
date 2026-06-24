import jwt from "jsonwebtoken";
import { User, IUser } from "../../models/User.model";
import { Role } from "../../models/Role.model";
import { Tenant } from "../../models/Tenant.model";
import { RefreshToken } from "../../models/RefreshToken.model";
import { ApiError } from "../../utils/ApiError";
import { comparePassword, hashPassword } from "../../utils/password";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/jwt";
import { JwtPayload } from "../../types/auth";
import { LoginInput, PinLoginInput } from "./auth.validation";

interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** Builds the public, safe representation of a user (no secrets). */
async function publicUser(user: IUser) {
  const role = await Role.findById(user.roleId);
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    scope: user.scope,
    tenantId: user.tenantId ? user.tenantId.toString() : null,
    roleId: user.roleId.toString(),
    roleKey: role?.key ?? null,
    roleName: role?.name ?? null,
    permissions: role?.permissions ?? [],
    canImpersonate: role?.canImpersonate ?? false,
    status: user.status,
    avatarUrl: user.avatarUrl,
    mustChangePassword: user.mustChangePassword,
  };
}

class AuthService {
  /** Issues, persists and returns an access/refresh token pair for a user. */
  private async issueTokens(user: IUser, role: { key: string }, meta: RequestMeta): Promise<TokenPair> {
    const payload = {
      sub: user._id.toString(),
      scope: user.scope,
      tenantId: user.tenantId ? user.tenantId.toString() : undefined,
      roleKey: role.key,
      email: user.email,
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    const decoded = jwt.decode(refreshToken) as { exp: number };
    await RefreshToken.create({
      user: user._id,
      token: refreshToken,
      expiresAt: new Date(decoded.exp * 1000),
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return { accessToken, refreshToken };
  }

  async login(input: LoginInput, meta: RequestMeta) {
    const { email, password, tenantSlug } = input;

    // Resolve tenant scope from the optional slug.
    let tenantId: string | null = null;
    if (tenantSlug) {
      const tenant = await Tenant.findOne({ slug: tenantSlug });
      if (!tenant) throw ApiError.notFound("Workspace not found");
      tenantId = tenant._id.toString();
    }

    const user = await User.findOne({ email, tenantId }).select("+password");
    if (!user) throw ApiError.unauthorized("Invalid credentials");
    if (user.status !== "active") throw ApiError.forbidden("Account is not active");

    const ok = await comparePassword(password, user.password);
    if (!ok) throw ApiError.unauthorized("Invalid credentials");

    const role = await Role.findById(user.roleId);
    if (!role) throw ApiError.forbidden("Assigned role not found");

    user.lastActiveAt = new Date();
    await user.save();

    const tokens = await this.issueTokens(user, role, meta);
    return { user: await publicUser(user), ...tokens };
  }

  /** Tenant staff sign-in by 6-digit PIN within a workspace (counter / POS). */
  async pinLogin(input: PinLoginInput, meta: RequestMeta) {
    const tenant = await Tenant.findOne({ slug: input.tenantSlug });
    if (!tenant) throw ApiError.notFound("Workspace not found");
    if (tenant.status === "suspended" || tenant.status === "archived") {
      throw ApiError.forbidden(`Workspace is ${tenant.status}`);
    }

    const user = await User.findOne({
      tenantId: tenant._id,
      scope: "tenant",
      pin: input.pin,
    }).select("+pin +password");
    if (!user) throw ApiError.unauthorized("Invalid PIN");
    if (user.status !== "active") throw ApiError.forbidden("Account is not active");

    const role = await Role.findById(user.roleId);
    if (!role) throw ApiError.forbidden("Assigned role not found");

    user.lastActiveAt = new Date();
    await user.save();

    const tokens = await this.issueTokens(user, role, meta);
    return { user: await publicUser(user), ...tokens };
  }

  /** Rotates a refresh token: revoke the old, issue a fresh pair. */
  async refresh(token: string, meta: RequestMeta) {
    let payload: JwtPayload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw ApiError.unauthorized("Invalid or expired refresh token");
    }

    const stored = await RefreshToken.findOne({ token });
    if (!stored || stored.revokedAt) throw ApiError.unauthorized("Refresh token revoked");

    const user = await User.findById(payload.sub);
    if (!user || user.status !== "active") throw ApiError.unauthorized("Account unavailable");

    const role = await Role.findById(user.roleId);
    if (!role) throw ApiError.forbidden("Assigned role not found");

    const tokens = await this.issueTokens(user, role, meta);
    stored.revokedAt = new Date();
    stored.replacedBy = tokens.refreshToken;
    await stored.save();

    return { user: await publicUser(user), ...tokens };
  }

  async logout(token: string) {
    await RefreshToken.updateOne({ token }, { revokedAt: new Date() });
  }

  async me(userId: string) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound("Account not found");
    return publicUser(user);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await User.findById(userId).select("+password");
    if (!user) throw ApiError.notFound("Account not found");
    const ok = await comparePassword(currentPassword, user.password);
    if (!ok) throw ApiError.badRequest("Current password is incorrect");
    user.password = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();
    // Invalidate existing sessions.
    await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  }
}

export const authService = new AuthService();
