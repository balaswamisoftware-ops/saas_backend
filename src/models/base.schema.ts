import { SchemaOptions, Schema } from "mongoose";

/**
 * Shared schema options applied to every model:
 *  - timestamps (createdAt / updatedAt)
 *  - `id` virtual, `_id`/`__v` stripped from JSON
 *  - any field marked `select: false` (e.g. passwords) stays hidden
 */
export const baseSchemaOptions = {
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform(_doc, ret: Record<string, unknown>) {
      ret.id = ret._id?.toString();
      delete ret._id;
      return ret;
    },
  },
  toObject: { virtuals: true },
} satisfies SchemaOptions;

/** Adds a tenant-scoping field + index. Reused by every tenant-owned model. */
export function withTenant(schema: Schema): Schema {
  schema.add({
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
  });
  return schema;
}
