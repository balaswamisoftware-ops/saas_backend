import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export type AuditScope = "platform" | "tenant";
export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "approve"
  | "reject"
  | "login"
  | "logout"
  | "permission_change"
  | "impersonate"
  | "revert";

/**
 * Unified audit trail for both consoles.
 * `before`/`after` snapshots make supported actions revertible by the Owner.
 */
export interface IAuditLog {
  _id: Types.ObjectId;
  scope: AuditScope;
  tenantId?: Types.ObjectId | null;
  actorId?: Types.ObjectId | null;
  actorName: string;
  actorEmail?: string;
  module: string;
  action: AuditAction;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
  userAgent?: string;
  reverted: boolean;
  revertedBy?: Types.ObjectId | null;
  revertedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    scope: { type: String, enum: ["platform", "tenant"], required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorName: { type: String, required: true },
    actorEmail: String,
    module: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    targetType: String,
    targetId: String,
    targetLabel: String,
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
    ip: String,
    userAgent: String,
    reverted: { type: Boolean, default: false },
    revertedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    revertedAt: Date,
  },
  baseSchemaOptions
);

auditLogSchema.index({ tenantId: 1, module: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export const AuditLog = model<IAuditLog>("AuditLog", auditLogSchema);
