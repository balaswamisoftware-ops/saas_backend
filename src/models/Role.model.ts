import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export type RoleScope = "platform" | "tenant";

export interface IRole {
  _id: Types.ObjectId;
  key: string;
  name: string;
  description?: string;
  scope: RoleScope;
  /** null for platform/system roles; set for tenant-owned roles. */
  tenantId?: Types.ObjectId | null;
  permissions: string[];
  isSystem: boolean;
  canImpersonate?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    key: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: String,
    scope: { type: String, enum: ["platform", "tenant"], required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
    permissions: { type: [String], default: [] },
    isSystem: { type: Boolean, default: false },
    canImpersonate: { type: Boolean, default: false },
  },
  baseSchemaOptions
);

// A role key is unique within its scope+tenant.
roleSchema.index({ scope: 1, tenantId: 1, key: 1 }, { unique: true });

export const Role = model<IRole>("Role", roleSchema);
