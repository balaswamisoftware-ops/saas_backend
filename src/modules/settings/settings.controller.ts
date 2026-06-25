import { Response } from "express";
import { Tenant, ITenantSettings } from "../../models/Tenant.model";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";
import { env } from "../../config/env";
import { presignLogoUpload } from "../../lib/s3";
import { SETTINGS_KEYS, UpdateSettingsInput, LogoUploadInput } from "./settings.validation";

/** Flattens a tenant into the settings shape the form consumes. */
function toSettingsView(tenant: {
  name: string;
  slug: string;
  logoUrl?: string;
  settings?: ITenantSettings;
}) {
  const settings = (tenant.settings as ITenantSettings | undefined) ?? {};
  // Plain object (Mongoose subdocs spread cleanly via toObject upstream).
  return {
    name: tenant.name,
    slug: tenant.slug,
    logoUrl: tenant.logoUrl,
    ...JSON.parse(JSON.stringify(settings)),
  };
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
    if (body.logoUrl !== undefined) tenant.logoUrl = body.logoUrl || undefined;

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

  /** Presigned S3 URL for uploading the organisation logo. */
  logoUploadUrl: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!env.s3.enabled) throw ApiError.internal("File storage is not configured");
    const tenant = await Tenant.findById(req.tenantId);
    if (!tenant) throw ApiError.notFound("Workspace not found");

    const { contentType } = req.body as LogoUploadInput;
    const { uploadUrl, fileUrl } = await presignLogoUpload({
      tenantId: tenant._id.toString(),
      contentType,
    });
    return ApiResponse.ok(res, { uploadUrl, fileUrl });
  }),
};
