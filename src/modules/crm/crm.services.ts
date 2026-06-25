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

/**
 * Bookings auto-generate receipt/booking numbers, stamp the operator, and keep
 * the denormalised counters in sync: each booking adds its `qty` to the event's
 * `registered` (tickets issued) and the seva's `bookingsCount`. Edits and
 * deletes reverse the previous contribution, and cancelled bookings don't count.
 */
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

  protected async afterCreate(doc: Doc<IBooking>) {
    await this.applyBookingCounters(doc, +1);
  }

  async update(id: string, data: Partial<IBooking>, ctx: ServiceContext = {}) {
    const before = await this.getById(id, ctx);
    const updated = await super.update(id, data, ctx);
    // Reverse the old contribution, apply the new (handles qty/event/seva/status changes).
    await this.applyBookingCounters(before, -1);
    await this.applyBookingCounters(updated, +1);
    return updated;
  }

  async remove(id: string, ctx: ServiceContext = {}) {
    const removed = await super.remove(id, ctx);
    await this.applyBookingCounters(removed, -1);
    return removed;
  }

  /** Adds (or subtracts) a booking's qty from its event + seva counters. */
  private async applyBookingCounters(b: Doc<IBooking>, sign: 1 | -1) {
    if (b.status === "cancelled") return; // cancelled bookings aren't "issued"
    const qty = (b.qty ?? 1) * sign;
    if (!qty) return;
    if (b.eventName) {
      await CrmEvent.updateOne(
        { tenantId: b.tenantId, title: b.eventName },
        { $inc: { registered: qty } }
      );
    }
    if (b.sevaName) {
      await Seva.updateOne(
        { tenantId: b.tenantId, name: b.sevaName },
        { $inc: { bookingsCount: qty } }
      );
    }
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
    // Stamp the operator who recorded it (for user-wise reports).
    data.recordedBy = ctx.actorName ?? data.recordedBy ?? "Unknown";
    return data;
  }

  protected async afterCreate(doc: Doc<IDonation>) {
    await this.applyToDevoteeTotal(doc, +1);
    await this.applyToPurpose(doc, +1);
  }

  async update(id: string, data: Partial<IDonation>, ctx: ServiceContext = {}) {
    const before = await this.getById(id, ctx);
    const updated = await super.update(id, data, ctx);
    // Move the contribution off the old donor/purpose and onto the new one.
    await this.applyToDevoteeTotal(before, -1);
    await this.applyToDevoteeTotal(updated, +1);
    await this.applyToPurpose(before, -1);
    await this.applyToPurpose(updated, +1);
    return updated;
  }

  async remove(id: string, ctx: ServiceContext = {}) {
    const removed = await super.remove(id, ctx);
    await this.applyToDevoteeTotal(removed, -1);
    await this.applyToPurpose(removed, -1);
    return removed;
  }

  /** Keep a donation purpose's count + total raised in sync. */
  private async applyToPurpose(donation: Doc<IDonation>, sign: 1 | -1) {
    const purpose = donation.purpose?.trim();
    if (!purpose) return;
    await DonationPurpose.updateOne(
      { tenantId: donation.tenantId, name: purpose },
      { $inc: { donationsCount: sign, totalRaised: (donation.amount ?? 0) * sign } }
    );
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
