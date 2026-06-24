import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

export interface IEvent {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  title: string;
  venue: string;
  startsAt: Date;
  endsAt: Date;
  capacity?: number;
  registered: number;
  status: "upcoming" | "ongoing" | "completed" | "cancelled";
  sevas: string[];
  printerId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true, index: true },
    venue: { type: String, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    capacity: Number,
    registered: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "cancelled"],
      default: "upcoming",
    },
    sevas: { type: [String], default: [] },
    printerId: { type: Schema.Types.ObjectId, ref: "Printer" },
  },
  baseSchemaOptions
);

withTenant(eventSchema);

export const CrmEvent = model<IEvent>("Event", eventSchema);
