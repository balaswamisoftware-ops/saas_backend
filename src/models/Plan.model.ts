import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export interface IPlan {
  _id: Types.ObjectId;
  name: string;
  tier: "free" | "starter" | "growth" | "enterprise";
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  seats: number;
  features: string[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const planSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true },
    tier: { type: String, enum: ["free", "starter", "growth", "enterprise"], required: true },
    priceMonthly: { type: Number, default: 0 },
    priceYearly: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    seats: { type: Number, default: 2 },
    features: { type: [String], default: [] },
    isPublic: { type: Boolean, default: true },
  },
  baseSchemaOptions
);

export const Plan = model<IPlan>("Plan", planSchema);
