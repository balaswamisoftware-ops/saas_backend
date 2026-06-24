import { AuditLog, AuditAction, AuditScope } from "../models/AuditLog.model";
import { AuthRequest } from "../types/auth";
import { logger } from "../config/logger";

export interface RecordAuditInput {
  scope: AuditScope;
  tenantId?: string | null;
  module: string;
  action: AuditAction;
  actorId?: string | null;
  actorName: string;
  actorEmail?: string;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
  userAgent?: string;
}

/**
 * Single entry point for writing the audit trail. Best-effort: a logging
 * failure must never break the business operation that triggered it.
 */
export async function recordAudit(input: RecordAuditInput): Promise<void> {
  try {
    await AuditLog.create({ ...input, reverted: false });
  } catch (err) {
    logger.error(`Failed to write audit log: ${(err as Error).message}`);
  }
}

/** Derives actor + request metadata from an authenticated request. */
export function auditActorFromReq(req: AuthRequest): {
  scope: AuditScope;
  tenantId?: string | null;
  actorId?: string | null;
  actorName: string;
  actorEmail?: string;
  ip?: string;
  userAgent?: string;
} {
  const user = req.user;
  return {
    scope: (user?.scope ?? "platform") as AuditScope,
    tenantId: req.tenantId ?? user?.tenantId ?? null,
    actorId: user?.id ?? null,
    actorName: user?.name ?? "system",
    actorEmail: user?.email,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  };
}
