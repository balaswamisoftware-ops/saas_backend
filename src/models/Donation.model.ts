import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface IDonation {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  devoteeName: string;
  amount: number;
  currency: string;
  method: "card" | "upi" | "cash" | "bank" | "cheque";
  purpose: string;
  receiptNo: string;
  date: Date;
  eventName?: string;
  anonymous?: boolean;
  mobile?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  pan?: string;
  gotra?: string;
  nakshatra?: string;
  issue80g?: boolean;
  notes?: string;
  /** Counter operator who recorded the donation (stamped server-side). */
  recordedBy?: string;
  status: "pending" | "confirmed" | "rejected";
  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    devoteeName: { type: String, required: true },
    amount: { type: Number, required: true, default: 0 },
    currency: { type: String, default: "INR" },
    method: { type: String, enum: ["card", "upi", "cash", "bank", "cheque"], default: "cash" },
    purpose: { type: String, required: true },
    receiptNo: { type: String, required: true, index: true },
    date: { type: Date, default: () => new Date() },
    eventName: String,
    anonymous: { type: Boolean, default: false },
    mobile: String,
    email: String,
    address: String,
    city: String,
    state: String,
    country: String,
    pincode: String,
    pan: String,
    gotra: String,
    nakshatra: String,
    issue80g: { type: Boolean, default: false },
    notes: String,
    recordedBy: String,
    status: { type: String, enum: ["pending", "confirmed", "rejected"], default: "confirmed" },
  },
  baseSchemaOptions
);

withTenant(donationSchema);

export const Donation = model<IDonation>("Donation", donationSchema);
