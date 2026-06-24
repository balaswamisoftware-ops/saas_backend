import {
  TENANT_MODULES,
  PLATFORM_MODULES,
  permissionsFor,
  WILDCARD,
} from "./permissions";

/** Roles are scoped either to the platform (SaaS) or to a tenant. */
export type RoleScope = "platform" | "tenant";

export interface RoleTemplate {
  key: string;
  name: string;
  description: string;
  scope: RoleScope;
  permissions: string[];
  /** System roles cannot be deleted and are provisioned automatically. */
  isSystem: true;
  /** Platform-only: may this role impersonate a tenant? */
  canImpersonate?: boolean;
}

/* ── Platform (SaaS console) system roles ───────────────────────────── */
export const PLATFORM_ROLE_TEMPLATES: RoleTemplate[] = [
  {
    key: "superadmin",
    name: "Super Admin",
    description: "Unrestricted access including employee, role management and impersonation.",
    scope: "platform",
    permissions: [WILDCARD],
    isSystem: true,
    canImpersonate: true,
  },
  {
    key: "admin",
    name: "Admin",
    description: "Manage tenants and employees; can impersonate any tenant.",
    scope: "platform",
    permissions: permissionsFor(PLATFORM_MODULES),
    isSystem: true,
    canImpersonate: true,
  },
  {
    key: "support",
    name: "Support",
    description: "Assist tenants with read access. Cannot impersonate.",
    scope: "platform",
    permissions: permissionsFor(PLATFORM_MODULES, ["read"]),
    isSystem: true,
    canImpersonate: false,
  },
  {
    key: "viewer",
    name: "Viewer",
    description: "Read-only access to platform dashboards.",
    scope: "platform",
    permissions: permissionsFor(["tenants", "invoices", "subscriptions"], ["read"]),
    isSystem: true,
    canImpersonate: false,
  },
];

/* ── Tenant default system roles (provisioned on tenant creation) ────── */
export const TENANT_ROLE_TEMPLATES: RoleTemplate[] = [
  {
    key: "owner",
    name: "Owner",
    description: "Full control of the tenant workspace, including billing and audit history.",
    scope: "tenant",
    permissions: [WILDCARD],
    isSystem: true,
  },
  {
    key: "admin",
    name: "Admin",
    description: "Manage day-to-day operations, employees and configuration.",
    scope: "tenant",
    permissions: permissionsFor(TENANT_MODULES.filter((m) => m !== "settings")),
    isSystem: true,
  },
  {
    key: "manager",
    name: "Manager",
    description: "Run counter operations and manage devotees, sevas, bookings and donations.",
    scope: "tenant",
    permissions: permissionsFor(
      ["devotees", "sevas", "bookings", "donations", "donationPurposes", "events", "reports"],
      ["create", "read", "update", "approve", "reject", "export"]
    ),
    isSystem: true,
  },
  {
    key: "employee",
    name: "Employee",
    description: "Counter staff: record bookings and donations, register devotees.",
    scope: "tenant",
    permissions: [
      ...permissionsFor(["bookings", "donations"], ["create", "read"]),
      // Counter staff can register a new devotee at the counter (by phone).
      ...permissionsFor(["devotees"], ["create", "read"]),
      ...permissionsFor(["sevas", "events"], ["read"]),
    ],
    isSystem: true,
  },
];

export const OWNER_ROLE_KEY = "owner";
export const SUPERADMIN_ROLE_KEY = "superadmin";
