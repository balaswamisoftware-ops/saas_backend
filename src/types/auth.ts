import { Request } from "express";
import { Scope } from "./common";

/** Decoded JWT access-token payload. */
export interface JwtPayload {
  sub: string; // user id
  scope: Scope;
  tenantId?: string;
  roleKey: string;
  email: string;
  type: "access" | "refresh";
}

/** The authenticated principal attached to the request by `authenticate`. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  scope: Scope;
  tenantId?: string;
  roleId: string;
  roleKey: string;
  permissions: string[];
  canImpersonate?: boolean;
}

/** Express request enriched by auth + tenant-context middleware. */
export interface AuthRequest extends Request {
  user?: AuthUser;
  /** Resolved tenant id for the current request (from token or :slug). */
  tenantId?: string;
  tenantSlug?: string;
}
