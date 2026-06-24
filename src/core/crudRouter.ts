import { Router } from "express";
import { ZodSchema } from "zod";
import { BaseService } from "./BaseService";
import { crudController } from "./crudController";
import { authorize } from "../middleware/authorize.middleware";
import { validate } from "../middleware/validate.middleware";

export interface CrudRouterOptions<T> {
  service: BaseService<T>;
  /** Permission + audit module name, e.g. "devotees". */
  module: string;
  createSchema?: ZodSchema;
  updateSchema?: ZodSchema;
  labelField?: string;
  /** Disable specific routes, e.g. `{ remove: false }`. */
  enabled?: Partial<Record<"list" | "get" | "create" | "update" | "remove", boolean>>;
}

/**
 * Produces a fully wired REST router for a resource:
 *   GET /  ·  GET /:id  ·  POST /  ·  PATCH /:id  ·  DELETE /:id
 * with RBAC (`module:action`), Zod validation and audit logging — zero
 * boilerplate per module. Mount it behind `authenticate` (+ `tenantContext`
 * for tenant resources).
 */
export function buildCrudRouter<T>(opts: CrudRouterOptions<T>): Router {
  const router = Router();
  const c = crudController(opts.service, { module: opts.module, labelField: opts.labelField });
  const on = (k: keyof NonNullable<CrudRouterOptions<T>["enabled"]>) => opts.enabled?.[k] !== false;
  const p = (action: string) => `${opts.module}:${action}`;

  if (on("list")) router.get("/", authorize(p("read")), c.list);
  if (on("get")) router.get("/:id", authorize(p("read")), c.get);
  if (on("create")) {
    const mw = opts.createSchema ? [validate(opts.createSchema)] : [];
    router.post("/", authorize(p("create")), ...mw, c.create);
  }
  if (on("update")) {
    const mw = opts.updateSchema ? [validate(opts.updateSchema)] : [];
    router.patch("/:id", authorize(p("update")), ...mw, c.update);
    router.put("/:id", authorize(p("update")), ...mw, c.update);
  }
  if (on("remove")) router.delete("/:id", authorize(p("delete")), c.remove);

  return router;
}
