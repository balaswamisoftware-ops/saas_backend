import { z } from "zod";

/* Schemas mirror the frontend domain types in seva-crm-saas/types. Tenant id is
   injected server-side from context, never trusted from the client. */

export const devoteeCreateSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(5),
  email: z.string().email().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional(),
  altPhone: z.string().trim().optional(),
  aadhaar: z.string().trim().optional(),
  city: z.string().trim().optional(),
  address: z.string().trim().optional(),
  state: z.string().trim().optional(),
  country: z.string().trim().optional(),
  pincode: z.string().trim().optional(),
  gotra: z.string().trim().optional(),
  nakshatra: z.string().trim().optional(),
  tags: z.array(z.string()).optional(),
  totalDonations: z.number().nonnegative().optional(),
  status: z.enum(["active", "inactive", "pending", "suspended", "archived"]).optional(),
});
export const devoteeUpdateSchema = devoteeCreateSchema.partial();

export const sevaCreateSchema = z.object({
  name: z.string().trim().min(2),
  category: z.string().trim().optional(),
  price: z.number().nonnegative(),
  currency: z.string().optional(),
  durationMins: z.number().nonnegative().optional(),
  active: z.boolean().optional(),
});
export const sevaUpdateSchema = sevaCreateSchema.partial();

export const bookingCreateSchema = z.object({
  receiptNo: z.string().trim().optional(),
  bookingNo: z.string().trim().optional(),
  eventName: z.string().trim().optional(),
  sevaName: z.string().trim().min(1),
  devoteeName: z.string().trim().min(1),
  qty: z.number().int().positive().optional(),
  amount: z.number().nonnegative(),
  currency: z.string().optional(),
  payment: z.enum(["cash", "upi", "card", "other"]).optional(),
  soldBy: z.string().trim().optional(),
  soldAt: z.coerce.date().optional(),
  status: z.enum(["confirmed", "pending", "completed", "cancelled"]).optional(),
});
export const bookingUpdateSchema = bookingCreateSchema.partial();

export const donationPurposeCreateSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  suggestedAmount: z.number().nonnegative().optional(),
  active: z.boolean().optional(),
});
export const donationPurposeUpdateSchema = donationPurposeCreateSchema.partial();

export const donationCreateSchema = z.object({
  devoteeName: z.string().trim().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().optional(),
  method: z.enum(["card", "upi", "cash", "bank", "cheque"]).optional(),
  purpose: z.string().trim().min(1),
  receiptNo: z.string().trim().optional(),
  date: z.coerce.date().optional(),
  eventName: z.string().trim().optional(),
  anonymous: z.boolean().optional(),
  mobile: z.string().trim().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  country: z.string().trim().optional(),
  pincode: z.string().trim().optional(),
  pan: z.string().trim().optional(),
  gotra: z.string().trim().optional(),
  nakshatra: z.string().trim().optional(),
  issue80g: z.boolean().optional(),
  notes: z.string().trim().optional(),
  status: z.enum(["pending", "confirmed", "rejected"]).optional(),
});
export const donationUpdateSchema = donationCreateSchema.partial();

export const eventCreateSchema = z.object({
  title: z.string().trim().min(2),
  venue: z.string().trim().min(1),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  capacity: z.number().int().nonnegative().optional(),
  registered: z.number().int().nonnegative().optional(),
  status: z.enum(["upcoming", "ongoing", "completed", "cancelled"]).optional(),
  sevas: z.array(z.string()).optional(),
  printerId: z.string().optional(),
});
export const eventUpdateSchema = eventCreateSchema.partial();

export const printerCreateSchema = z.object({
  name: z.string().trim().min(2),
  model: z.string().trim().optional(),
  connection: z.enum(["ethernet", "usb", "wifi", "bluetooth"]).optional(),
  ipAddress: z.string().trim().optional(),
  layout: z.enum(["55mm", "80mm", "a4"]).optional(),
  backupPrinterId: z.string().optional(),
  notes: z.string().trim().optional(),
  status: z.enum(["online", "offline", "disabled"]).optional(),
});
export const printerUpdateSchema = printerCreateSchema.partial();
