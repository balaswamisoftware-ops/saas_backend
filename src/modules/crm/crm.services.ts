import { Model } from "mongoose";
import { BaseRepository, Doc } from "../../core/BaseRepository";
import { BaseService, ServiceContext } from "../../core/BaseService";
import { Devotee, IDevotee } from "../../models/Devotee.model";
import { Seva, ISeva } from "../../models/Seva.model";
import { Booking, IBooking } from "../../models/Booking.model";
import { Donation, IDonation } from "../../models/Donation.model";
import { DonationPurpose, IDonationPurpose } from "../../models/DonationPurpose.model";
import { CrmEvent, IEvent } from "../../models/Event.model";
import { Printer, IPrinter } from "../../models/Printer.model";

/** Tiny helper that wires a model into a tenant-scoped BaseService. */
function tenantService<T>(model: Model<T>, label: string, searchFields: string[]): BaseService<T> {
  return new BaseService<T>(new BaseRepository<T>(model), {
    label,
    tenantScoped: true,
    searchFields,
  });
}

export const devoteeService = tenantService<IDevotee>(Devotee, "Devotee", [
  "name",
  "email",
  "phone",
  "city",
  "gotra",
  "nakshatra",
]);

export const sevaService = tenantService<ISeva>(Seva, "Seva", ["name", "category"]);

export const donationPurposeService = tenantService<IDonationPurpose>(
  DonationPurpose,
  "Donation purpose",
  ["name", "description"]
);

export const eventService = tenantService<IEvent>(CrmEvent, "Event", ["title", "venue"]);

export const printerService = tenantService<IPrinter>(Printer, "Printer", [
  "name",
  "model",
  "ipAddress",
]);

/** Bookings auto-generate receipt/booking numbers when omitted. */
class BookingService extends BaseService<IBooking> {
  constructor() {
    super(new BaseRepository<IBooking>(Booking), {
      label: "Booking",
      tenantScoped: true,
      searchFields: ["receiptNo", "bookingNo", "sevaName", "devoteeName", "eventName"],
    });
  }
  protected async beforeCreate(data: Partial<IBooking>, ctx: ServiceContext) {
    const year = new Date().getFullYear();
    const seq = (await this.repo.count({ tenantId: ctx.tenantId } as object)) + 1;
    if (!data.receiptNo) data.receiptNo = `RCP-${year}-${String(seq).padStart(4, "0")}`;
    if (!data.bookingNo) data.bookingNo = `BK${year}-${String(seq).padStart(4, "0")}`;
    // "Sold by" is the authenticated counter operator — stamped server-side,
    // never trusted from the client.
    data.soldBy = ctx.actorName ?? data.soldBy ?? "Unknown";
    return data;
  }
}
export const bookingService = new BookingService();

/**
 * Donations auto-generate a receipt number when omitted, and keep each
 * devotee's `totalDonations` running total in sync (matched by phone, which is
 * the unique devotee identity within a tenant).
 */
class DonationService extends BaseService<IDonation> {
  constructor() {
    super(new BaseRepository<IDonation>(Donation), {
      label: "Donation",
      tenantScoped: true,
      searchFields: ["devoteeName", "receiptNo", "purpose", "mobile", "email"],
    });
  }
  protected async beforeCreate(data: Partial<IDonation>, ctx: ServiceContext) {
    if (!data.receiptNo) {
      const seq = (await this.repo.count({ tenantId: ctx.tenantId } as object)) + 1001;
      data.receiptNo = `RC-${seq}`;
    }
    return data;
  }

  protected async afterCreate(doc: Doc<IDonation>) {
    await this.applyToDevoteeTotal(doc, +1);
  }

  async update(id: string, data: Partial<IDonation>, ctx: ServiceContext = {}) {
    const before = await this.getById(id, ctx);
    const updated = await super.update(id, data, ctx);
    // Move the contribution off the old donor and onto the new one.
    await this.applyToDevoteeTotal(before, -1);
    await this.applyToDevoteeTotal(updated, +1);
    return updated;
  }

  async remove(id: string, ctx: ServiceContext = {}) {
    const removed = await super.remove(id, ctx);
    await this.applyToDevoteeTotal(removed, -1);
    return removed;
  }

  /** Add (or subtract) a donation's amount from the matching devotee's total. */
  private async applyToDevoteeTotal(donation: Doc<IDonation>, sign: 1 | -1) {
    if (donation.anonymous) return;
    const phone = donation.mobile?.trim();
    const amount = (donation.amount ?? 0) * sign;
    if (!phone || !amount) return;
    await Devotee.updateOne(
      { tenantId: donation.tenantId, phone },
      { $inc: { totalDonations: amount } }
    );
  }
}
export const donationService = new DonationService();
