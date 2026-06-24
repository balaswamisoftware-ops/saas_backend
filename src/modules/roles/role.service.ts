import { Role, IRole } from "../../models/Role.model";
import { BaseRepository, Doc } from "../../core/BaseRepository";
import { BaseService, ServiceContext } from "../../core/BaseService";
import { ApiError } from "../../utils/ApiError";
import {
  TENANT_ROLE_TEMPLATES,
  PLATFORM_ROLE_TEMPLATES,
  OWNER_ROLE_KEY,
} from "../../constants/roles";
import { slugify } from "../../utils/slugify";

class RoleRepository extends BaseRepository<IRole> {
  constructor() {
    super(Role);
  }
}

/**
 * Role management + provisioning. Tenant-scoped listing constrains to the
 * tenant's own roles; platform roles live with `tenantId: null`.
 */
class RoleService extends BaseService<IRole> {
  constructor(private readonly roleRepo: RoleRepository) {
    super(roleRepo, { label: "Role", searchFields: ["name", "key", "description"] });
  }

  /** Tenant role listing: only that tenant's roles. */
  listForTenant(query: Record<string, unknown>, ctx: ServiceContext) {
    return super.list(query, {}, { tenantId: ctx.tenantId });
  }

  listForPlatform(query: Record<string, unknown>) {
    return super.list(query, {}, { scope: "platform", tenantId: null });
  }

  /** Idempotently creates the platform system roles. Returns key→role map. */
  async provisionPlatformRoles(): Promise<Record<string, IRole>> {
    const map: Record<string, IRole> = {};
    for (const t of PLATFORM_ROLE_TEMPLATES) {
      const role = await Role.findOneAndUpdate(
        { scope: "platform", tenantId: null, key: t.key },
        {
          $setOnInsert: {
            key: t.key,
            name: t.name,
            description: t.description,
            scope: "platform",
            tenantId: null,
            permissions: t.permissions,
            isSystem: true,
            canImpersonate: t.canImpersonate ?? false,
          },
        },
        { upsert: true, new: true }
      );
      map[t.key] = role!;
    }
    return map;
  }

  /** Creates the default Owner/Admin/Manager/Employee roles for a new tenant. */
  async provisionTenantRoles(tenantId: string): Promise<Record<string, IRole>> {
    const map: Record<string, IRole> = {};
    for (const t of TENANT_ROLE_TEMPLATES) {
      const role = await Role.findOneAndUpdate(
        { scope: "tenant", tenantId, key: t.key },
        {
          $setOnInsert: {
            key: t.key,
            name: t.name,
            description: t.description,
            scope: "tenant",
            tenantId,
            permissions: t.permissions,
            isSystem: true,
          },
        },
        { upsert: true, new: true }
      );
      map[t.key] = role!;
    }
    return map;
  }

  async getOwnerRole(tenantId: string): Promise<IRole> {
    const role = await Role.findOne({ scope: "tenant", tenantId, key: OWNER_ROLE_KEY });
    if (!role) throw ApiError.internal("Owner role not provisioned for tenant");
    return role;
  }

  /** Creates a custom tenant role with module-wise permissions. */
  async createTenantRole(
    data: { name: string; description?: string; permissions: string[] },
    ctx: ServiceContext
  ): Promise<Doc<IRole>> {
    const key = slugify(data.name);
    const exists = await Role.exists({ scope: "tenant", tenantId: ctx.tenantId, key });
    if (exists) throw ApiError.conflict("A role with this name already exists");
    return Role.create({
      key,
      name: data.name,
      description: data.description,
      scope: "tenant",
      tenantId: ctx.tenantId,
      permissions: data.permissions,
      isSystem: false,
    });
  }

  async updateRole(id: string, data: Partial<IRole>, ctx: ServiceContext): Promise<Doc<IRole>> {
    const role = await this.getById(id, {});
    if (role.isSystem && data.permissions) {
      throw ApiError.forbidden("System role permissions cannot be modified");
    }
    if (ctx.tenantId && role.tenantId?.toString() !== ctx.tenantId) {
      throw ApiError.forbidden("Cross-tenant role access denied");
    }
    const updated = await Role.findByIdAndUpdate(
      id,
      { name: data.name, description: data.description, permissions: data.permissions },
      { new: true, runValidators: true, omitUndefined: true } as object
    );
    if (!updated) throw ApiError.notFound("Role not found");
    return updated;
  }

  async deleteRole(id: string, ctx: ServiceContext): Promise<void> {
    const role = await this.getById(id, {});
    if (role.isSystem) throw ApiError.forbidden("System roles cannot be deleted");
    if (ctx.tenantId && role.tenantId?.toString() !== ctx.tenantId) {
      throw ApiError.forbidden("Cross-tenant role access denied");
    }
    await Role.findByIdAndDelete(id);
  }
}

export const roleService = new RoleService(new RoleRepository());
