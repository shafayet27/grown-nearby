import type { NextRequest } from "next/server";
import { getSeller } from "@/lib/seller";
import { csvResponse, fetchOrders, parseParams, rangeFor, sellerRows, slug, toCsv } from "@/lib/reports";

// Downloads the seller's orders for the chosen day, week or month as a spreadsheet (CSV)
export async function GET(request: NextRequest) {
  const { supabase, userId, shop } = await getSeller();
  if (!userId || !shop) return new Response("Please sign in as a seller.", { status: 403 });

  const sp = request.nextUrl.searchParams;
  const { period, date } = parseParams({ period: sp.get("period") ?? undefined, date: sp.get("date") ?? undefined });
  const range = rangeFor(period, date);
  const orders = await fetchOrders(supabase, range, shop.id);

  const name = `grown-nearby-${slug(shop.name)}-${period}-${range.from}${range.from === range.to ? "" : `-to-${range.to}`}.csv`;
  return csvResponse(toCsv(sellerRows(orders)), name);
}
