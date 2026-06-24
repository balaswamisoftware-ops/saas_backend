import { User, IUser } from "../../models/User.model";
import { Role } from "../../models/Role.model";
import { Tenant } from "../../models/Tenant.model";
import { BaseRepository, Doc } from "../../core/BaseRepository";
import { BaseService, ServiceContext } from "../../core/BaseService";
import { ApiError } from "../../utils/ApiError";
import { hashPassword, generateTempPassword } from "../../utils/password";
import { normalizePagination, buildPaginatedResult } from "../../utils/pagination";
import { Scope } from "../../types/common";
import { CreateUserInput, UpdateUserInput } from "./user.validation";

/**
 * Flattens a user document into the API shape, adding `roleKey`/`roleName` so
 * the UI can show a human role label (the raw doc only carries `roleId`).
 */
export async function serializeUser(u: Doc<IUser>): Promise<Record<string, unknown>> {
  const json = u.toJSON() as Record<string, unknown>;
  const role = json.roleId as
    | { id?: string; _id?: unknown; key?: string; name?: string }
    | string
    | undefined;

  // A *populated* role is an object carrying `key`/`name`; an unpopulated one is
  // just an ObjectId (also `typeof === "object"`), so check for the fields.
  if (role && typeof role === "object" && ("key" in role || "name" in role)) {
    json.roleId = role.id ?? String(role._id);
    json.roleKey = role.key;
    json.roleName = role.name;
  } else if (role) {
    const id = typeof role === "object" ? String((role as { _id?: unknown })._id ?? role) : role;
    json.roleId = id;
    const r = await Role.findById(id).select("key name");
    if (r) {
      json.roleKey = r.key;
      json.roleName = r.name;
    }
  }
  return json;
}

class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }
}

interface UserContext extends ServiceContext {
  scope: Scope;
}

/**
 * Employee/user management for both consoles. Scope (platform vs tenant) is
 * supplied by the caller so the same service powers SaaS staff and tenant staff.
 */
class UserService extends BaseService<IUser> {
  constructor(private readonly userRepo: UserRepository) {
    super(userRepo, { label: "Employee", searchFields: ["name", "email", "phone"] });
  }

  private filterFor(ctx: UserContext) {
    return ctx.scope === "tenant"
      ? { scope: "tenant", tenantId: ctx.tenantId }
      : { scope: "platform", tenantId: null };
  }

  /** Paginated employees with the role populated (for `roleKey`/`roleName`). */
  async listEmployees(query: Record<string, unknown>, ctx: UserContext) {
    const { skip, limit, sort, page, search } = normalizePagination(query);
    const filter = { ...this.filterFor(ctx), ...this.searchFilter(search) };
    const [items, total] = await Promise.all([
      User.find(filter)
        .select("+pin")
        .populate("roleId", "key name")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      User.countDocuments(filter).exec(),
    ]);
    const serialized = await Promise.all(items.map((u) => serializeUser(u as Doc<IUser>)));
    return buildPaginatedResult(serialized, total, page, limit);
  }

  async getEmployee(id: string, ctx: UserContext): Promise<Doc<IUser>> {
    const user = await User.findOne({ _id: id, ...this.filterFor(ctx) })
      .select("+pin")
      .populate("roleId", "key name");
    if (!user) throw ApiError.notFound("Employee not found");
    return user as Doc<IUser>;
  }

  /** Validates the role belongs to the caller's scope/tenant. */
  private async assertRole(roleId: string, ctx: UserContext) {
    const role = await Role.findById(roleId);
    if (!role) throw ApiError.badRequest("Role not found");
    if (ctx.scope === "tenant" && role.tenantId?.toString() !== ctx.tenantId) {
      throw ApiError.badRequest("Role does not belong to this tenant");
    }
    if (ctx.scope === "platform" && role.scope !== "platform") {
      throw ApiError.badRequest("Role is not a platform role");
    }
    return role;
  }

  async createEmployee(input: CreateUserInput, ctx: UserContext) {
    await this.assertRole(input.roleId, ctx);
    const temporaryPassword = input.password ?? generateTempPassword();

    const user = await User.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: await hashPassword(temporaryPassword),
      scope: ctx.scope,
      tenantId: ctx.scope === "tenant" ? ctx.tenantId : null,
      roleId: input.roleId,
      status: input.status ?? "active",
      phone: input.phone,
      altPhone: input.altPhone,
      gender: input.gender,
      dob: input.dob,
      pin: input.pin,
      avatarUrl: input.avatarUrl,
      mustChangePassword: !input.password,
    });

    if (ctx.scope === "tenant" && ctx.tenantId) {
      await Tenant.updateOne({ _id: ctx.tenantId }, { $inc: { membersCount: 1 } });
    }

    return { user, temporaryPassword: input.password ? undefined : temporaryPassword };
  }

  async updateEmployee(id: string, input: UpdateUserInput, ctx: UserContext): Promise<Doc<IUser>> {
    await this.getEmployee(id, ctx);
    if (input.roleId) await this.assertRole(input.roleId, ctx);

    const update: Record<string, unknown> = { ...input };
    delete update.password;
    if (input.password) update.password = await hashPassword(input.password);

    const user = await this.userRepo.updateById(id, update, this.filterFor(ctx));
    if (!user) throw ApiError.notFound("Employee not found");
    return user;
  }

  async removeEmployee(id: string, ctx: UserContext): Promise<Doc<IUser>> {
    const user = await this.userRepo.deleteById(id, this.filterFor(ctx));
    if (!user) throw ApiError.notFound("Employee not found");
    if (ctx.scope === "tenant" && ctx.tenantId) {
      await Tenant.updateOne({ _id: ctx.tenantId }, { $inc: { membersCount: -1 } });
    }
    return user;
  }
}

export const userService = new UserService(new UserRepository());
