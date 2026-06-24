import { z } from "zod";

/** Update payload for a tenant's own organisation settings. */
export const updateSettingsSchema = z.object({
  name: z.string().trim().min(2).optional(),
  legalName: z.string().trim().optional(),
  supportEmail: z.string().email().optional().or(z.literal("")),
  website: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  altPhone: z.string().trim().optional(),
  addressLine1: z.string().trim().optional(),
  addressLine2: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  pincode: z.string().trim().optional(),
  country: z.string().trim().optional(),
  gstin: z.string().trim().optional(),
  pan: z.string().trim().optional(),
  reg80g: z.string().trim().optional(),
  reg12a: z.string().trim().optional(),
  trustRegNo: z.string().trim().optional(),
  currency: z.string().trim().optional(),
  timezone: z.string().trim().optional(),
  /** Receipt layout designs keyed by paper size; shape owned by the frontend. */
  receiptLayouts: z.record(z.any()).optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

/** Keys that live inside the tenant `settings` sub-document (everything but name). */
export const SETTINGS_KEYS = [
  "legalName",
  "supportEmail",
  "website",
  "phone",
  "altPhone",
  "addressLine1",
  "addressLine2",
  "city",
  "state",
  "pincode",
  "country",
  "gstin",
  "pan",
  "reg80g",
  "reg12a",
  "trustRegNo",
  "currency",
  "timezone",
  "receiptLayouts",
] as const;
