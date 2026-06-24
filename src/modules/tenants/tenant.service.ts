import { Tenant, ITenant } from "../../models/Tenant.model";
import { User } from "../../models/User.model";
import { BaseRepository, Doc } from "../../core/BaseRepository";
import { BaseService } from "../../core/BaseService";
import { ApiError } from "../../utils/ApiError";
import { uniqueSlug } from "../../utils/slugify";
import { hashPassword, generateTempPassword } from "../../utils/password";
import { roleService } from "../roles/role.service";
import { CreateTenantInput } from "./tenant.validation";

/** Default counter/POS PIN assigned to a new tenant's owner; changeable later. */
export const DEFAULT_OWNER_PIN = "123456";

class TenantRepository extends BaseRepository<ITenant> {
  constructor() {
    super(Tenant);
  }
}

export interface TenantBootstrapResult {
  tenant: Doc<ITenant>;
  owner: {
    id: string;
    name: string;
    email: string;
    /** Temporary password — surfaced once so the SaaS admin can hand it over. */
    temporaryPassword: string;
    pin: string;
    mustChangePassword: boolean;
  };
}

class TenantService extends BaseService<ITenant> {
  constructor(private readonly tenantRepo: TenantRepository) {
    super(tenantRepo, {
      label: "Tenant",
      tenantScoped: false,
      searchFields: ["name", "slug", "ownerEmail", "country"],
    });
  }

  /**
   * Tenant creation flow:
   *   1. Generate a unique slug from the name.
   *   2. Create the tenant record.
   *   3. Provision the default tenant roles (Owner/Admin/Manager/Employee).
   *   4. Create the first employee from the provided email and assign Owner.
   *   5. Generate login credentials and return them to the SaaS admin.
   */
  async createWithOwner(input: CreateTenantInput): Promise<TenantBootstrapResult> {
    const ownerEmail = input.ownerEmail.toLowerCase();

    const slug = await uniqueSlug(input.slug ?? input.name, (s) =>
      this.tenantRepo.exists({ slug: s })
    );

    const tenant = await this.tenantRepo.create({
      name: input.name,
      slug,
      ownerEmail,
      plan: input.plan ?? "free",
      country: input.country ?? "IN",
      seats: input.seats ?? 2,
      status: "active",
      membersCount: 1,
    });
    const tenantId = tenant._id.toString();

    try {
      await roleService.provisionTenantRoles(tenantId);
      const ownerRole = await roleService.getOwnerRole(tenantId);

      const temporaryPassword = input.ownerPassword ?? generateTempPassword();
      // Owner starts with a known default PIN; they can change it after first login.
      const pin = DEFAULT_OWNER_PIN;

      const owner = await User.create({
        name: input.ownerName ?? input.name + " Owner",
        email: ownerEmail,
        password: await hashPassword(temporaryPassword),
        scope: "tenant",
        tenantId,
        roleId: ownerRole._id,
        status: "active",
        pin,
        mustChangePassword: !input.ownerPassword,
      });

      tenant.ownerUserId = owner._id;
      await tenant.save();

      return {
        tenant,
        owner: {
          id: owner._id.toString(),
          name: owner.name,
          email: owner.email,
          temporaryPassword,
          pin,
          mustChangePassword: owner.mustChangePassword,
        },
      };
    } catch (err) {
      // Roll back the half-created tenant so retries get a clean slate.
      await this.tenantRepo.deleteById(tenantId);
      if ((err as { code?: number }).code === 11000) {
        throw ApiError.conflict("An account with this owner email already exists");
      }
      throw err;
    }
  }

  getBySlug(slug: string): Promise<ITenant | null> {
    return this.tenantRepo.findOne({ slug });
  }

  /** Lightweight platform-wide stats for the SaaS dashboard. */
  async stats() {
    const [total, active, suspended, pending] = await Promise.all([
      this.tenantRepo.count({}),
      this.tenantRepo.count({ status: "active" }),
      this.tenantRepo.count({ status: "suspended" }),
      this.tenantRepo.count({ status: "pending" }),
    ]);
    const mrrAgg = await Tenant.aggregate([{ $group: { _id: null, mrr: { $sum: "$mrr" } } }]);
    return { total, active, suspended, pending, mrr: mrrAgg[0]?.mrr ?? 0 };
  }
}

export const tenantService = new TenantService(new TenantRepository());
