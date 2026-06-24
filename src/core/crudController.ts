import { Response, NextFunction, RequestHandler } from "express";
import { BaseService, ServiceContext } from "./BaseService";
import { AuthRequest } from "../types/auth";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { recordAudit, auditActorFromReq } from "./audit.recorder";

export interface CrudControllerOptions {
  /** Audit module name, e.g. "devotees". When set, mutations are logged. */
  module?: string;
  /** Field used as a human label in audit entries (default "name"). */
  labelField?: string;
}

/**
 * Builds the five standard REST handlers (list/get/create/update/remove) for a
 * service. Tenant context + audit logging are wired automatically, so a domain
 * module is usually just `crudController(service, { module })`.
 */
export function crudController<T>(service: BaseService<T>, options: CrudControllerOptions = {}) {
  const labelField = options.labelField ?? "name";
  const ctxOf = (req: AuthRequest): ServiceContext => ({
    tenantId: req.tenantId,
    actorId: req.user?.id,
    actorName: req.user?.name,
  });

  const labelOf = (doc: unknown): string | undefined => {
    const rec = doc as Record<string, unknown>;
    const v = rec?.[labelField];
    return typeof v === "string" ? v : undefined;
  };

  const audit = async (
    req: AuthRequest,
    action: "create" | "update" | "delete",
    doc: { id?: string; _id?: unknown; toJSON(): unknown },
    before?: unknown
  ) => {
    if (!options.module) return;
    await recordAudit({
      ...auditActorFromReq(req),
      module: options.module,
      action,
      targetType: options.module,
      targetId: (doc as unknown as { id?: string; _id?: unknown }).id ?? String((doc as { _id?: unknown })._id),
      targetLabel: labelOf(doc),
      before,
      after: action === "delete" ? undefined : doc,
    });
  };

  const list: RequestHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.list(req.query, ctxOf(req));
    return ApiResponse.paginated(res, result.items, result.meta);
  });

  const get: RequestHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
    const doc = await service.getById(req.params.id, ctxOf(req));
    return ApiResponse.ok(res, doc);
  });

  const create: RequestHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
    const doc = await service.create(req.body, ctxOf(req));
    await audit(req, "create", doc);
    return ApiResponse.created(res, doc);
  });

  const update: RequestHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
    const before = (await service.getById(req.params.id, ctxOf(req))).toJSON();
    const doc = await service.update(req.params.id, req.body, ctxOf(req));
    await audit(req, "update", doc, before);
    return ApiResponse.ok(res, doc, "Updated");
  });

  const remove: RequestHandler = asyncHandler(
    async (req: AuthRequest, res: Response, _next: NextFunction) => {
      const doc = await service.remove(req.params.id, ctxOf(req));
      await audit(req, "delete", doc, doc.toJSON());
      return ApiResponse.ok(res, { id: req.params.id }, "Deleted");
    }
  );

  return { list, get, create, update, remove };
}
