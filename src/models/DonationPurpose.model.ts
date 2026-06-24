import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface IDonationPurpose {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  description?: string;
  suggestedAmount?: number;
  active: boolean;
  donationsCount: number;
  totalRaised: number;
  createdAt: Date;
  updatedAt: Date;
}

const donationPurposeSchema = new Schema<IDonationPurpose>(
  {
    name: { type: String, required: true, trim: true },
    description: String,
    suggestedAmount: Number,
    active: { type: Boolean, default: true },
    donationsCount: { type: Number, default: 0 },
    totalRaised: { type: Number, default: 0 },
  },
  baseSchemaOptions
);

withTenant(donationPurposeSchema);

export const DonationPurpose = model<IDonationPurpose>("DonationPurpose", donationPurposeSchema);
