import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

/**
 * Persisted refresh tokens enable rotation + server-side revocation
 * (logout, "log out everywhere", token theft mitigation).
 */
export interface IRefreshToken {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  token: string;
  expiresAt: Date;
  revokedAt?: Date;
  replacedBy?: string;
  userAgent?: string;
  ip?: string;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    replacedBy: String,
    userAgent: String,
    ip: String,
  },
  baseSchemaOptions
);

// TTL cleanup of expired tokens.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = model<IRefreshToken>("RefreshToken", refreshTokenSchema);
