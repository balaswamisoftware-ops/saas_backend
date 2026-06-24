import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface ISeva {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  category?: string;
  price: number;
  currency: string;
  durationMins?: number;
  active: boolean;
  bookingsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const sevaSchema = new Schema<ISeva>(
  {
    name: { type: String, required: true, trim: true, index: true },
    category: String,
    price: { type: Number, required: true, default: 0 },
    currency: { type: String, default: "INR" },
    durationMins: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    bookingsCount: { type: Number, default: 0 },
  },
  baseSchemaOptions
);

withTenant(sevaSchema);

export const Seva = model<ISeva>("Seva", sevaSchema);
