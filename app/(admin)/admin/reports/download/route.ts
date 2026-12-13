import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/admin";
import { adminRows, bySeller, csvResponse, fetchOrders, parseParams, rangeFor, sellerTotalsRows, toCsv } from "@/lib/reports";

// Downloads the platform's orders (or a line per seller) for the chosen day, week or month as a spreadsheet (CSV)
export async function GET(request: NextRequest) {
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return new Response("Not allowed.", { status: 403 });

  const sp = request.nextUrl.searchParams;
  const { period, date } = parseParams({ period: sp.get("period") ?? undefined, date: sp.get("date") ?? undefined });
  const range = rangeFor(period, date);
  const orders = await fetchOrders(supabase, range);

  const kind = sp.get("report") === "sellers" ? "sellers" : "orders";
  const rows = kind === "sellers" ? sellerTotalsRows(bySeller(orders)) : adminRows(orders);
  const name = `grown-nearby-${kind}-${period}-${range.from}${range.from === range.to ? "" : `-to-${range.to}`}.csv`;
  return csvResponse(toCsv(rows), name);
}
