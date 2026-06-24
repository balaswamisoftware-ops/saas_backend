import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface IBooking {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  receiptNo: string;
  bookingNo: string;
  eventName?: string;
  sevaName: string;
  devoteeName: string;
  qty: number;
  amount: number;
  currency: string;
  payment: "cash" | "upi" | "card" | "other";
  soldBy: string;
  soldAt: Date;
  status: "confirmed" | "pending" | "completed" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    receiptNo: { type: String, required: true, index: true },
    bookingNo: { type: String, required: true, index: true },
    eventName: String,
    sevaName: { type: String, required: true },
    devoteeName: { type: String, required: true },
    qty: { type: Number, default: 1 },
    amount: { type: Number, required: true, default: 0 },
    currency: { type: String, default: "INR" },
    payment: { type: String, enum: ["cash", "upi", "card", "other"], default: "cash" },
    soldBy: { type: String, required: true },
    soldAt: { type: Date, default: () => new Date() },
    status: {
      type: String,
      enum: ["confirmed", "pending", "completed", "cancelled"],
      default: "confirmed",
    },
  },
  baseSchemaOptions
);

withTenant(bookingSchema);

export const Booking = model<IBooking>("Booking", bookingSchema);
