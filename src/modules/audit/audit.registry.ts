import { Model } from "mongoose";
import { Devotee } from "../../models/Devotee.model";
import { Seva } from "../../models/Seva.model";
import { Booking } from "../../models/Booking.model";
import { Donation } from "../../models/Donation.model";
import { DonationPurpose } from "../../models/DonationPurpose.model";
import { CrmEvent } from "../../models/Event.model";
import { Printer } from "../../models/Printer.model";

/**
 * Maps an audit `module` to its model, enabling generic revert of supported
 * tenant resources. Only data modules are revertible; auth/config are not.
 */
export const REVERTIBLE_MODELS: Record<string, Model<any>> = {
  devotees: Devotee,
  sevas: Seva,
  bookings: Booking,
  donations: Donation,
  donationPurposes: DonationPurpose,
  events: CrmEvent,
  printers: Printer,
};

export function getRevertibleModel(module: string): Model<any> | undefined {
  return REVERTIBLE_MODELS[module];
}
