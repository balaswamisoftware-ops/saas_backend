import { Response } from "express";
import { z } from "zod";
import { Devotee } from "../../models/Devotee.model";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AuthRequest } from "../../types/auth";
import { recordAudit, auditActorFromReq } from "../../core/audit.recorder";

export const findOrCreateSchema = z.object({
  phone: z.string().trim().min(4, "Phone number is required"),
  name: z.string().trim().optional(),
  gotra: z.string().trim().optional(),
  nakshatra: z.string().trim().optional(),
  email: z.string().email().optional().or(z.literal("")),
});

/**
 * Counter-flow helper: look a devotee up by phone (the unique identity within a
 * tenant) and create them if they don't exist yet. Returns the devotee plus a
 * `created` flag so the UI can tell the operator a new record was registered.
 */
export const findOrCreateDevotee = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId;
  if (!tenantId) throw ApiError.badRequest("Tenant context is required");

  const { phone, name, gotra, nakshatra, email } = req.body as z.infer<typeof findOrCreateSchema>;

  const existing = await Devotee.findOne({ tenantId, phone });
  if (existing) {
    return ApiResponse.ok(res, { devotee: existing, created: false }, "Devotee found");
  }

  const devotee = await Devotee.create({
    tenantId,
    phone,
    name: name?.trim() || phone,
    gotra: gotra || undefined,
    nakshatra: nakshatra || undefined,
    email: email || undefined,
    status: "active",
  });

  await recordAudit({
    ...auditActorFromReq(req),
    module: "devotees",
    action: "create",
    targetType: "devotees",
    targetId: devotee._id.toString(),
    targetLabel: devotee.name,
    after: devotee.toJSON(),
  });

  return ApiResponse.created(res, { devotee, created: true }, "Devotee registered");
});
