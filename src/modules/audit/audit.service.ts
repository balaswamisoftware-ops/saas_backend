import { FilterQuery } from "mongoose";
import { AuditLog, IAuditLog } from "../../models/AuditLog.model";
import { BaseRepository } from "../../core/BaseRepository";
import { BaseService } from "../../core/BaseService";
import { ApiError } from "../../utils/ApiError";
import { recordAudit } from "../../core/audit.recorder";
import { getRevertibleModel } from "./audit.registry";
import { AuthUser } from "../../types/auth";

class AuditRepository extends BaseRepository<IAuditLog> {
  constructor() {
    super(AuditLog);
  }
}

interface AuditQuery {
  module?: string;
  action?: string;
  actorId?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}

interface AuditContext {
  scope: "platform" | "tenant";
  tenantId?: string;
}

/** Strips server-managed fields before re-applying a snapshot. */
function cleanSnapshot(snap: Record<string, unknown>) {
  const { id, _id, createdAt, updatedAt, __v, ...rest } = snap;
  return rest;
}

class AuditService extends BaseService<IAuditLog> {
  constructor(private readonly auditRepo: AuditRepository) {
    super(auditRepo, {
      label: "Audit log",
      searchFields: ["actorName", "actorEmail", "module", "action", "targetLabel"],
    });
  }

  async listLogs(query: AuditQuery, ctx: AuditContext) {
    const filter: FilterQuery<IAuditLog> =
      ctx.scope === "tenant" ? { scope: "tenant", tenantId: ctx.tenantId } : { scope: "platform" };
    if (query.module) filter.module = query.module;
    if (query.action) filter.action = query.action;
    if (query.actorId) filter.actorId = query.actorId;
    return super.list(query, {}, filter);
  }

  /**
   * Reverts a supported audit entry (Owner-only, enforced by route).
   *   - create → delete the created document
   *   - update → restore the `before` snapshot
   *   - delete → recreate from the `before` snapshot
   */
  async revert(logId: string, ctx: AuditContext, actor: AuthUser): Promise<IAuditLog> {
    const log = await this.auditRepo.findById(logId);
    if (!log) throw ApiError.notFound("Audit entry not found");
    if (ctx.scope === "tenant" && log.tenantId?.toString() !== ctx.tenantId) {
      throw ApiError.forbidden("Cross-tenant audit access denied");
    }
    if (log.reverted) throw ApiError.conflict("This change has already been reverted");

    const Model = getRevertibleModel(log.module);
    if (!Model) throw ApiError.badRequest(`'${log.module}' changes cannot be reverted`);
    if (!["create", "update", "delete"].includes(log.action)) {
      throw ApiError.badRequest(`Action '${log.action}' cannot be reverted`);
    }
    if (!log.targetId) throw ApiError.badRequest("Audit entry has no target to revert");

    const scopeFilter = ctx.tenantId ? { tenantId: ctx.tenantId } : {};

    if (log.action === "create") {
      await Model.findOneAndDelete({ _id: log.targetId, ...scopeFilter });
    } else if (log.action === "update") {
      if (!log.before) throw ApiError.badRequest("No previous state stored");
      await Model.findOneAndUpdate(
        { _id: log.targetId, ...scopeFilter },
        cleanSnapshot(log.before as Record<string, unknown>),
        { new: true, overwrite: true }
      );
    } else if (log.action === "delete") {
      if (!log.before) throw ApiError.badRequest("No previous state stored");
      const snap = log.before as Record<string, unknown>;
      await Model.create({ _id: snap.id ?? log.targetId, ...cleanSnapshot(snap) });
    }

    log.reverted = true;
    log.revertedBy = actor.id as unknown as IAuditLog["revertedBy"];
    log.revertedAt = new Date();
    await log.save();

    await recordAudit({
      scope: ctx.scope,
      tenantId: ctx.tenantId ?? null,
      module: log.module,
      action: "revert",
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      targetType: log.targetType,
      targetId: log.targetId,
      targetLabel: log.targetLabel,
      before: log.after,
      after: log.before,
    });

    return log;
  }
}

export const auditService = new AuditService(new AuditRepository());
