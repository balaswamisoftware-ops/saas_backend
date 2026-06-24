/**
 * Module-wise permission catalogue.
 *
 * A permission is a `"<module>:<action>"` string. Roles hold an array of these.
 * Wildcards are supported by the authorize middleware:
 *   - `"*"`            → all permissions (super admin / owner)
 *   - `"<module>:*"`   → every action on a module
 */

export const ACTIONS = [
  "create",
  "read",
  "update",
  "delete",
  "approve",
  "reject",
  "export",
  "manage",
] as const;
export type Action = (typeof ACTIONS)[number];

/** Tenant-side business modules (the CRM/ERP surface). */
export const TENANT_MODULES = [
  "devotees",
  "sevas",
  "bookings",
  "donations",
  "donationPurposes",
  "events",
  "printers",
  "receiptLayouts",
  "employees",
  "roles",
  "reports",
  "settings",
  "auditLogs",
] as const;
export type TenantModule = (typeof TENANT_MODULES)[number];

/** Platform-side (SaaS console) modules. */
export const PLATFORM_MODULES = [
  "tenants",
  "plans",
  "subscriptions",
  "invoices",
  "employees",
  "roles",
  "auditLogs",
] as const;
export type PlatformModule = (typeof PLATFORM_MODULES)[number];

export const ALL_MODULES = [...new Set([...TENANT_MODULES, ...PLATFORM_MODULES])];

/** Helper to build every `module:action` permission for a set of modules. */
export function permissionsFor(modules: readonly string[], actions: readonly Action[] = ACTIONS): string[] {
  return modules.flatMap((m) => actions.map((a) => `${m}:${a}`));
}

export const WILDCARD = "*";
