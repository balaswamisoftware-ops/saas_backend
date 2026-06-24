import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export type UserScope = "platform" | "tenant";
export type UserStatus = "active" | "inactive" | "pending" | "suspended" | "archived";
export type Gender = "male" | "female" | "other";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string; // hashed, select:false
  scope: UserScope;
  tenantId?: Types.ObjectId | null;
  roleId: Types.ObjectId;
  status: UserStatus;
  avatarUrl?: string;
  pin?: string;
  phone?: string;
  altPhone?: string;
  dob?: string;
  gender?: Gender;
  lastActiveAt?: Date;
  /** Forces a password reset on next login (used for provisioned owners). */
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, select: false },
    scope: { type: String, enum: ["platform", "tenant"], required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "suspended", "archived"],
      default: "active",
    },
    avatarUrl: String,
    pin: { type: String, select: false },
    phone: String,
    altPhone: String,
    dob: String,
    gender: { type: String, enum: ["male", "female", "other"] },
    lastActiveAt: Date,
    mustChangePassword: { type: Boolean, default: false },
  },
  baseSchemaOptions
);

// Email unique per scope+tenant (same email could exist across tenants).
userSchema.index({ email: 1, tenantId: 1 }, { unique: true });

export const User = model<IUser>("User", userSchema);
