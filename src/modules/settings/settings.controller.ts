import { Response } from "express";
import { Tenant, ITenantSettings } from "../../models/Tenant.model";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";
import { SETTINGS_KEYS, UpdateSettingsInput } from "./settings.validation";

/** Flattens a tenant into the settings shape the form consumes. */
function toSettingsView(tenant: { name: string; slug: string; settings?: ITenantSettings }) {
  const settings = (tenant.settings as ITenantSettings | undefined) ?? {};
  // Plain object (Mongoose subdocs spread cleanly via toObject upstream).
  return { name: tenant.name, slug: tenant.slug, ...JSON.parse(JSON.stringify(settings)) };
}

export const settingsController = {
  /** The owner's own organisation profile. */
  get: asyncHandler(async (req: AuthRequest, res: Response) => {
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) throw ApiError.notFound("Workspace not found");
    return ApiResponse.ok(res, toSettingsView(tenant));
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) throw ApiError.notFound("Workspace not found");
    const before = toSettingsView(tenant);

    const body = req.body as UpdateSettingsInput;
    if (body.name !== undefined) tenant.name = body.name;

    // Merge only the provided settings keys into the sub-document.
    const nextSettings = { ...(tenant.settings ?? {}) } as Record<string, unknown>;
    for (const key of SETTINGS_KEYS) {
      if (body[key] !== undefined) nextSettings[key] = body[key];
    }
    tenant.set("settings", nextSettings);
    await tenant.save();

    await recordAudit({
      ...auditActorFromReq(req),
      module: "settings",
      action: "update",
      targetType: "tenant",
      targetId: tenant._id.toString(),
      targetLabel: tenant.name,
      before,
      after: toSettingsView(tenant),
    });

    return ApiResponse.ok(res, toSettingsView(tenant), "Settings saved");
  }),
};
