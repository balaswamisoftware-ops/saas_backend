import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export interface ISubscription {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  planId: Types.ObjectId;
  status: "trialing" | "active" | "past_due" | "canceled" | "paused";
  cycle: "monthly" | "yearly";
  seats: number;
  amount: number;
  currency: string;
  startedAt: Date;
  renewsAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    status: {
      type: String,
      enum: ["trialing", "active", "past_due", "canceled", "paused"],
      default: "trialing",
    },
    cycle: { type: String, enum: ["monthly", "yearly"], default: "monthly" },
    seats: { type: Number, default: 1 },
    amount: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    startedAt: { type: Date, default: () => new Date() },
    renewsAt: { type: Date, required: true },
  },
  baseSchemaOptions
);

export const Subscription = model<ISubscription>("Subscription", subscriptionSchema);
