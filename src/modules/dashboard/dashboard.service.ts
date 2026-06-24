import { Tenant } from "../../models/Tenant.model";
import { Subscription } from "../../models/Subscription.model";
import { Invoice } from "../../models/Invoice.model";
import { Devotee } from "../../models/Devotee.model";
import { Donation } from "../../models/Donation.model";
import { Booking } from "../../models/Booking.model";
import { CrmEvent } from "../../models/Event.model";
import { Seva } from "../../models/Seva.model";

const sum = async (model: { aggregate: Function }, match: object, field: string): Promise<number> => {
  const r = await model.aggregate([{ $match: match }, { $group: { _id: null, t: { $sum: `$${field}` } } }]);
  return r[0]?.t ?? 0;
};

export const dashboardService = {
  /** SaaS console metrics. */
  async platform() {
    const [tenants, activeTenants, openInvoices, mrr] = await Promise.all([
      Tenant.countDocuments({}),
      Tenant.countDocuments({ status: "active" }),
      Invoice.countDocuments({ status: "open" }),
      sum(Tenant, {}, "mrr"),
    ]);
    const activeSubs = await Subscription.countDocuments({ status: "active" });
    return {
      metrics: [
        { label: "Tenants", value: String(tenants) },
        { label: "Active tenants", value: String(activeTenants) },
        { label: "Active subscriptions", value: String(activeSubs) },
        { label: "MRR", value: `₹${mrr.toLocaleString("en-IN")}` },
        { label: "Open invoices", value: String(openInvoices) },
      ],
    };
  },

  /** Tenant console metrics. */
  async tenant(tenantId: string) {
    const match = { tenantId };
    const [devotees, bookings, events, sevas, totalDonations, todayDonations] = await Promise.all([
      Devotee.countDocuments(match),
      Booking.countDocuments(match),
      CrmEvent.countDocuments(match),
      Seva.countDocuments(match),
      sum(Donation, match, "amount"),
      sum(Booking, match, "amount"),
    ]);
    return {
      metrics: [
        { label: "Devotees", value: String(devotees) },
        { label: "Bookings", value: String(bookings) },
        { label: "Active events", value: String(events) },
        { label: "Sevas", value: String(sevas) },
        { label: "Donations", value: `₹${totalDonations.toLocaleString("en-IN")}` },
        { label: "Counter sales", value: `₹${todayDonations.toLocaleString("en-IN")}` },
      ],
    };
  },

  /** Tenant reports — monthly donations (last 6 months) + top sevas by revenue. */
  async tenantReports(tenantId: string) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyAgg: { _id: { y: number; m: number }; amount: number }[] = await Donation.aggregate([
      { $match: { tenantId, date: { $gte: start } } },
      { $group: { _id: { y: { $year: "$date" }, m: { $month: "$date" } }, amount: { $sum: "$amount" } } },
    ]);

    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthly: { month: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const found = monthlyAgg.find((a) => a._id.y === y && a._id.m === m);
      monthly.push({ month: MONTHS[d.getMonth()], amount: found?.amount ?? 0 });
    }

    const sevaAgg: { _id: string; amount: number }[] = await Booking.aggregate([
      { $match: { tenantId } },
      { $group: { _id: "$sevaName", amount: { $sum: "$amount" } } },
      { $sort: { amount: -1 } },
      { $limit: 5 },
    ]);
    const sevaTotal = sevaAgg.reduce((s, x) => s + x.amount, 0) || 1;
    const bySeva = sevaAgg.map((x) => ({
      name: x._id ?? "—",
      amount: x.amount,
      share: Math.round((x.amount / sevaTotal) * 100),
    }));

    const ytd = monthly.reduce((s, m) => s + m.amount, 0);
    return { monthly, bySeva, ytd };
  },
};
