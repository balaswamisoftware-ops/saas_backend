import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export type TenantStatus = "active" | "inactive" | "pending" | "suspended" | "archived";
export type PlanTier = "free" | "starter" | "growth" | "enterprise";

/** Organisation profile/settings the tenant owner manages from the Settings page. */
export interface ITenantSettings {
  legalName?: string;
  supportEmail?: string;
  website?: string;
  phone?: string;
  altPhone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  gstin?: string;
  pan?: string;
  reg80g?: string;
  reg12a?: string;
  trustRegNo?: string;
  currency?: string;
  timezone?: string;
  /** Receipt layout designs keyed by paper size ("55mm" | "80mm" | "a4").
   *  Free-form (the shape is owned by the frontend designer). */
  receiptLayouts?: Record<string, unknown>;
}

export interface ITenant {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  logoUrl?: string;
  ownerEmail: string;
  ownerUserId?: Types.ObjectId;
  plan: PlanTier;
  status: TenantStatus;
  seats: number;
  membersCount: number;
  mrr: number;
  country: string;
  settings: ITenantSettings;
  createdAt: Date;
  updatedAt: Date;
}

const tenantSettingsSchema = new Schema<ITenantSettings>(
  {
    legalName: String,
    supportEmail: String,
    website: String,
    phone: String,
    altPhone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    country: String,
    gstin: String,
    pan: String,
    reg80g: String,
    reg12a: String,
    trustRegNo: String,
    currency: { type: String, default: "INR" },
    timezone: { type: String, default: "Asia/Kolkata" },
    receiptLayouts: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const tenantSchema = new Schema<ITenant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    logoUrl: String,
    ownerEmail: { type: String, required: true, lowercase: true, trim: true },
    ownerUserId: { type: Schema.Types.ObjectId, ref: "User" },
    plan: { type: String, enum: ["free", "starter", "growth", "enterprise"], default: "free" },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "suspended", "archived"],
      default: "active",
    },
    seats: { type: Number, default: 2 },
    membersCount: { type: Number, default: 0 },
    mrr: { type: Number, default: 0 },
    country: { type: String, default: "IN" },
    settings: { type: tenantSettingsSchema, default: () => ({}) },
  },
  baseSchemaOptions
);

export const Tenant = model<ITenant>("Tenant", tenantSchema);
