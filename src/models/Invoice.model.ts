import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions } from "./base.schema";

export interface IInvoice {
  _id: Types.ObjectId;
  number: string;
  tenantId: Types.ObjectId;
  tenantName: string;
  amount: number;
  currency: string;
  status: "paid" | "open" | "void" | "uncollectible";
  issuedAt: Date;
  dueAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const invoiceSchema = new Schema<IInvoice>(
  {
    number: { type: String, required: true, unique: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    tenantName: { type: String, required: true },
    amount: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["paid", "open", "void", "uncollectible"], default: "open" },
    issuedAt: { type: Date, default: () => new Date() },
    dueAt: { type: Date, required: true },
  },
  baseSchemaOptions
);

export const Invoice = model<IInvoice>("Invoice", invoiceSchema);
