import { FilterQuery } from "mongoose";
import { BaseRepository, Doc } from "./BaseRepository";
import { ApiError } from "../utils/ApiError";
import { normalizePagination, buildPaginatedResult } from "../utils/pagination";
import { PaginationQuery, PaginatedResult } from "../types/common";

export interface ServiceContext {
  /** Tenant the request operates within (undefined for platform-global data). */
  tenantId?: string;
  /** The authenticated user performing the action (for stamping audit-ish fields). */
  actorId?: string;
  actorName?: string;
}

export interface BaseServiceOptions {
  /** Fields included in case-insensitive `?search=` matching. */
  searchFields?: string[];
  /** When true, all queries are constrained to `ctx.tenantId`. */
  tenantScoped?: boolean;
  /** Human label used in error messages, e.g. "Devotee". */
  label?: string;
}

/**
 * Generic business-logic layer. Adds tenant scoping, search and pagination on
 * top of the repository so individual modules need almost no code. Override any
 * method (or the `beforeCreate`/`beforeUpdate` hooks) for custom rules.
 */
export class BaseService<T> {
  constructor(
    protected readonly repo: BaseRepository<T>,
    protected readonly options: BaseServiceOptions = {}
  ) {}

  protected get label(): string {
    return this.options.label ?? "Resource";
  }

  /** Builds the mandatory base filter (tenant scope) for a context. */
  protected scopeFilter(ctx: ServiceContext): FilterQuery<T> {
    if (this.options.tenantScoped) {
      if (!ctx.tenantId) throw ApiError.badRequest("Tenant context is required");
      return { tenantId: ctx.tenantId } as FilterQuery<T>;
    }
    return {} as FilterQuery<T>;
  }

  protected searchFilter(search?: string): FilterQuery<T> {
    const fields = this.options.searchFields ?? [];
    if (!search || fields.length === 0) return {} as FilterQuery<T>;
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    return { $or: fields.map((f) => ({ [f]: rx })) } as FilterQuery<T>;
  }

  async list(
    query: PaginationQuery,
    ctx: ServiceContext = {},
    extraFilter: FilterQuery<T> = {}
  ): Promise<PaginatedResult<Doc<T>>> {
    const { skip, limit, sort, page, search } = normalizePagination(query);
    const filter = {
      ...this.scopeFilter(ctx),
      ...this.searchFilter(search),
      ...extraFilter,
    } as FilterQuery<T>;
    const { items, total } = await this.repo.paginate(filter, { skip, limit, sort });
    return buildPaginatedResult(items, total, page, limit);
  }

  async getById(id: string, ctx: ServiceContext = {}): Promise<Doc<T>> {
    const doc = await this.repo.findById(id, this.scopeFilter(ctx));
    if (!doc) throw ApiError.notFound(`${this.label} not found`);
    return doc;
  }

  async create(data: Partial<T>, ctx: ServiceContext = {}): Promise<Doc<T>> {
    const payload = await this.beforeCreate(
      { ...data, ...(this.options.tenantScoped ? { tenantId: ctx.tenantId } : {}) } as Partial<T>,
      ctx
    );
    const doc = await this.repo.create(payload);
    await this.afterCreate(doc, ctx);
    return doc;
  }

  async update(id: string, data: Partial<T>, ctx: ServiceContext = {}): Promise<Doc<T>> {
    await this.getById(id, ctx); // 404 if not in scope
    const payload = await this.beforeUpdate(data, ctx);
    const updated = await this.repo.updateById(id, payload as object, this.scopeFilter(ctx));
    if (!updated) throw ApiError.notFound(`${this.label} not found`);
    return updated;
  }

  async remove(id: string, ctx: ServiceContext = {}): Promise<Doc<T>> {
    const deleted = await this.repo.deleteById(id, this.scopeFilter(ctx));
    if (!deleted) throw ApiError.notFound(`${this.label} not found`);
    return deleted;
  }

  /* ── Override hooks ──────────────────────────────────────────────── */
  protected async beforeCreate(data: Partial<T>, _ctx: ServiceContext): Promise<Partial<T>> {
    return data;
  }
  /** Runs after a successful create — e.g. to update denormalised counters. */
  protected async afterCreate(_doc: Doc<T>, _ctx: ServiceContext): Promise<void> {
    /* no-op by default */
  }
  protected async beforeUpdate(data: Partial<T>, _ctx: ServiceContext): Promise<Partial<T>> {
    return data;
  }
}
