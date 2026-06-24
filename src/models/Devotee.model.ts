import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface IDevotee {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  email?: string;
  gender?: "male" | "female" | "other";
  phone: string;
  altPhone?: string;
  aadhaar?: string;
  city?: string;
  address?: string;
  state?: string;
  country?: string;
  pincode?: string;
  gotra?: string;
  nakshatra?: string;
  tags: string[];
  totalDonations: number;
  status: "active" | "inactive" | "pending" | "suspended" | "archived";
  joinedAt: Date;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const devoteeSchema = new Schema<IDevotee>(
  {
    name: { type: String, required: true, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    gender: { type: String, enum: ["male", "female", "other"] },
    phone: { type: String, required: true, index: true },
    altPhone: String,
    aadhaar: String,
    city: String,
    address: String,
    state: String,
    country: { type: String, default: "IN" },
    pincode: String,
    gotra: String,
    nakshatra: String,
    tags: { type: [String], default: [] },
    totalDonations: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "suspended", "archived"],
      default: "active",
    },
    joinedAt: { type: Date, default: () => new Date() },
    avatarUrl: String,
  },
  baseSchemaOptions
);

withTenant(devoteeSchema);

// Phone is the unique identity of a devotee within a tenant — names collide
// (many people share the same full name), phone numbers do not.
devoteeSchema.index({ tenantId: 1, phone: 1 }, { unique: true });

export const Devotee = model<IDevotee>("Devotee", devoteeSchema);
