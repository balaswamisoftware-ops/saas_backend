import { Schema, model, Document, Types } from "mongoose";
import { baseSchemaOptions, withTenant } from "./base.schema";

// `Omit<Document, "model">` so our string `model` field does not collide with
// Mongoose's built-in `Document.model()` method.
export interface IPrinter extends Omit<Document, "model"> {
  _id: Types.ObjectId;
  tenantId: Types.ObjectId;
  name: string;
  model?: string;
  connection: "ethernet" | "usb" | "wifi" | "bluetooth";
  ipAddress?: string;
  layout: "55mm" | "80mm" | "a4";
  backupPrinterId?: Types.ObjectId;
  notes?: string;
  status: "online" | "offline" | "disabled";
  createdAt: Date;
  updatedAt: Date;
}

const printerSchema = new Schema<IPrinter>(
  {
    name: { type: String, required: true, trim: true },
    model: String,
    connection: {
      type: String,
      enum: ["ethernet", "usb", "wifi", "bluetooth"],
      default: "usb",
    },
    ipAddress: String,
    layout: { type: String, enum: ["55mm", "80mm", "a4"], default: "80mm" },
    backupPrinterId: { type: Schema.Types.ObjectId, ref: "Printer" },
    notes: String,
    status: { type: String, enum: ["online", "offline", "disabled"], default: "offline" },
  },
  baseSchemaOptions
);

withTenant(printerSchema);

export const Printer = model<IPrinter>("Printer", printerSchema);
