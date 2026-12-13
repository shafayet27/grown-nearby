import { createClient } from "@/lib/auth/server";

type Db = Awaited<ReturnType<typeof createClient>>;

export type Period = "day" | "week" | "month";

export const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
];

const DAY = 24 * 60 * 60 * 1000;
const ZONE = "Europe/London";

/* ---------------------------- dates (UK time) ---------------------------- */

// Today's date in the UK, as YYYY-MM-DD
export function todayLondon(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

// How many minutes the UK is ahead of UTC at a moment in time (0 in winter, 60 in summer)
function londonOffsetMinutes(utcMs: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, timeZoneName: "shortOffset" }).formatToParts(new Date(utcMs));
  const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = /GMT([+-]\d+)?/.exec(name);
  return m && m[1] ? parseInt(m[1], 10) * 60 : 0;
}

// The exact moment a UK calendar day begins (midnight in London), as UTC milliseconds
function londonMidnightMs(y: number, m: number, d: number): number {
  const guess = Date.UTC(y, m - 1, d);
  return guess - londonOffsetMinutes(guess) * 60 * 1000;
}

function validDate(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseParams(p: { period?: string; date?: string }) {
  const period: Period = p.period === "day" || p.period === "week" ? p.period : "month";
  const date = validDate(p.date) ? p.date : todayLondon();
  return { period, date };
}

export type Range = {
  period: Period;
  date: string;
  start: string; // first moment (ISO)
  end: string; // first moment after the period (ISO)
  from: string; // first day, YYYY-MM-DD
  to: string; // last day, YYYY-MM-DD
  label: string;
  prev: string;
  next: string;
};

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fmt = (ms: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(new Date(ms));

export function rangeFor(period: Period, date: string): Range {
  const [y, m, d] = date.split("-").map(Number);
  const base = Date.UTC(y, m - 1, d);
  let start: number, end: number, prev: number, next: number;

  if (period === "day") {
    start = base;
    end = base + DAY;
    prev = base - DAY;
    next = base + DAY;
  } else if (period === "week") {
    const sinceMonday = (new Date(base).getUTCDay() + 6) % 7;
    start = base - sinceMonday * DAY;
    end = start + 7 * DAY;
    prev = start - 7 * DAY;
    next = start + 7 * DAY;
  } else {
    start = Date.UTC(y, m - 1, 1);
    end = Date.UTC(y, m, 1);
    prev = Date.UTC(y, m - 2, 1);
    next = end;
  }

  const instant = (cal: number) => {
    const dt = new Date(cal);
    return new Date(londonMidnightMs(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())).toISOString();
  };
  const last = end - DAY;

  let label: string;
  if (period === "day") label = fmt(start, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  else if (period === "month") label = fmt(start, { month: "long", year: "numeric" });
  else label = `${fmt(start, { day: "numeric", month: "short" })} to ${fmt(last, { day: "numeric", month: "short", year: "numeric" })}`;

  return { period, date, start: instant(start), end: instant(end), from: ymd(start), to: ymd(last), label, prev: ymd(prev), next: ymd(next) };
}

// "2026-12-13 19:36" in UK time
export function londonStamp(iso: string | null): string {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/* ------------------------------- the money ------------------------------- */

export const money = (pence: number) => (pence / 100).toFixed(2);

export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    let s = String(v);
    // Stops spreadsheet programs treating text as a formula
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // The leading mark makes Excel read the file as UTF-8, so £ shows correctly
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function csvResponse(csv: string, filename: string) {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "shop";

/* ------------------------------ the orders ------------------------------ */

export type ReportOrder = {
  id: string;
  shop_id: string;
  number: number;
  status: string;
  payment_status: string;
  payout_status: string;
  paid_at: string | null;
  delivery_method: string;
  buyer_name: string;
  subtotal_pence: number;
  delivery_fee_pence: number;
  total_pence: number;
  commission_percent: number;
  commission_pence: number;
  seller_amount_pence: number;
  stripe_payment_intent: string | null;
  shops: { name: string };
  order_items: { quantity: number }[];
};

const REPORT_SELECT =
  "id,shop_id,number,status,payment_status,payout_status,paid_at,delivery_method,buyer_name,subtotal_pence,delivery_fee_pence,total_pence,commission_percent,commission_pence,seller_amount_pence,stripe_payment_intent,shops(name),order_items(quantity)";

// Every order paid in the period (all of them, not just the first page)
export async function fetchOrders(db: Db, range: Range, shopId?: string): Promise<ReportOrder[]> {
  const out: ReportOrder[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    let q = db.from("orders").select(REPORT_SELECT).gte("paid_at", range.start).lt("paid_at", range.end);
    if (shopId) q = q.eq("shop_id", shopId);
    const { data } = await q.order("paid_at", { ascending: true }).range(from, from + 999);
    const rows = (data ?? []) as unknown as ReportOrder[];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

// An order that counts as a sale: paid and not cancelled
export const isSale = (o: ReportOrder) => o.payment_status === "paid" && o.status !== "cancelled";
// An order that was paid and then cancelled (refunded, or a refund is due)
export const isRefund = (o: ReportOrder) => o.payment_status === "refunded" || (o.payment_status === "paid" && o.status === "cancelled");

export function orderStatus(o: ReportOrder): string {
  if (o.payment_status === "refunded") return "Refunded";
  if (o.status === "cancelled") return "Cancelled (refund due)";
  if (o.status === "completed") return "Completed";
  return "In progress";
}

export function payoutStatus(o: ReportOrder): string {
  if (!isSale(o)) return "None";
  if (o.status !== "completed") return "Not due yet";
  return o.payout_status === "paid" ? "Paid out" : o.payout_status === "failed" ? "Failed" : "In progress";
}

const sum = (list: ReportOrder[], f: (o: ReportOrder) => number) => list.reduce((s, o) => s + f(o), 0);

export function summarise(orders: ReportOrder[]) {
  const sales = orders.filter(isSale);
  const refunds = orders.filter(isRefund);
  const completed = sales.filter((o) => o.status === "completed");
  return {
    count: sales.length,
    items: sum(sales, (o) => o.subtotal_pence),
    delivery: sum(sales, (o) => o.delivery_fee_pence),
    total: sum(sales, (o) => o.total_pence),
    commission: sum(sales, (o) => o.commission_pence),
    net: sum(sales, (o) => o.seller_amount_pence),
    completedNet: sum(completed, (o) => o.seller_amount_pence),
    paidOut: sum(completed.filter((o) => o.payout_status === "paid"), (o) => o.seller_amount_pence),
    refundCount: refunds.length,
    refundTotal: sum(refunds, (o) => o.total_pence),
  };
}

const qty = (o: ReportOrder) => o.order_items.reduce((s, i) => s + i.quantity, 0);

// One line per order, for a seller
export function sellerRows(orders: ReportOrder[]): (string | number)[][] {
  return [
    ["Order number", "Date paid (UK time)", "Buyer", "Delivery method", "Items (qty)", "Item sales (£)", "Delivery charge (£)", "Order total (£)", "Refunded (£)", "Commission rate (%)", "Commission (£)", "You receive (£)", "Order status", "Payout status"],
    ...orders.map((o) => {
      const sale = isSale(o);
      return [
        o.number, londonStamp(o.paid_at), o.buyer_name, o.delivery_method, qty(o),
        money(o.subtotal_pence), money(o.delivery_fee_pence), money(o.total_pence),
        isRefund(o) ? money(o.total_pence) : "0.00",
        o.commission_percent, sale ? money(o.commission_pence) : "0.00", sale ? money(o.seller_amount_pence) : "0.00",
        orderStatus(o), payoutStatus(o),
      ];
    }),
  ];
}

// One line per order, for the team (all sellers)
export function adminRows(orders: ReportOrder[]): (string | number)[][] {
  return [
    ["Order number", "Date paid (UK time)", "Seller", "Buyer", "Delivery method", "Item sales (£)", "Delivery charge (£)", "Order total (£)", "Refunded (£)", "Commission rate (%)", "Commission (£)", "Owed to seller (£)", "Order status", "Payout status", "Stripe payment reference"],
    ...orders.map((o) => {
      const sale = isSale(o);
      return [
        o.number, londonStamp(o.paid_at), o.shops.name, o.buyer_name, o.delivery_method,
        money(o.subtotal_pence), money(o.delivery_fee_pence), money(o.total_pence),
        isRefund(o) ? money(o.total_pence) : "0.00",
        o.commission_percent, sale ? money(o.commission_pence) : "0.00", sale ? money(o.seller_amount_pence) : "0.00",
        orderStatus(o), payoutStatus(o), o.stripe_payment_intent ?? "",
      ];
    }),
  ];
}

export type SellerTotals = {
  shop: string;
  count: number;
  items: number;
  delivery: number;
  total: number;
  commission: number;
  net: number;
  refunded: number;
};

// A line per seller, for the team
export function bySeller(orders: ReportOrder[]): SellerTotals[] {
  const map = new Map<string, SellerTotals>();
  for (const o of orders) {
    const t = map.get(o.shop_id) ?? { shop: o.shops.name, count: 0, items: 0, delivery: 0, total: 0, commission: 0, net: 0, refunded: 0 };
    if (isSale(o)) {
      t.count += 1;
      t.items += o.subtotal_pence;
      t.delivery += o.delivery_fee_pence;
      t.total += o.total_pence;
      t.commission += o.commission_pence;
      t.net += o.seller_amount_pence;
    } else if (isRefund(o)) {
      t.refunded += o.total_pence;
    }
    map.set(o.shop_id, t);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export function sellerTotalsRows(list: SellerTotals[]): (string | number)[][] {
  return [
    ["Seller", "Orders", "Item sales (£)", "Delivery charges (£)", "Order total (£)", "Commission (£)", "Owed to seller (£)", "Refunded (£)"],
    ...list.map((t) => [t.shop, t.count, money(t.items), money(t.delivery), money(t.total), money(t.commission), money(t.net), money(t.refunded)]),
  ];
}
