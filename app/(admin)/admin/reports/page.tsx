import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { bySeller, fetchOrders, isSale, londonStamp, orderStatus, parseParams, payoutStatus, rangeFor, summarise } from "@/lib/reports";
import { pounds } from "@/lib/shop";
import PrintButton from "@/components/PrintButton";
import ReportControls from "@/components/ReportControls";

export const metadata: Metadata = { title: "Reports – Admin – Grown Nearby" };

type SearchParams = Promise<{ period?: string; date?: string }>;

export default function AdminReportsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading reports…</p>
        </main>
      }
    >
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-green-100 p-4">
      <p className="text-sm text-green-900/70">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-green-900 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-green-900/60">{hint}</p>}
    </div>
  );
}

async function ReportsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { period, date } = parseParams(await searchParams);
  const range = rangeFor(period, date);

  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const orders = await fetchOrders(supabase, range);
  const t = summarise(orders);
  const sellers = bySeller(orders);
  const shown = orders.slice(0, 100);
  const query = `period=${range.period}&date=${range.date}`;
  const dl = "rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800";

  return (
    <main className="px-4 py-6 sm:py-8 print:p-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Reports</h1>
          <p className="text-green-900/70 print:hidden">For your bookkeeping and your accountant.</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a href={`/admin/reports/download?${query}&report=orders`} className={dl}>Download all orders (CSV)</a>
          <a href={`/admin/reports/download?${query}&report=sellers`} className={dl}>Download by seller (CSV)</a>
          <PrintButton label="Print or save as PDF" />
        </div>
      </div>

      <ReportControls basePath="/admin/reports" range={range} />

      <div className="mt-6">
        <h2 className="text-xl font-bold">Grown Nearby</h2>
        <p className="text-green-900/70">{range.label} · orders by the date they were paid</p>
      </div>

      <section aria-label="Totals" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Orders" value={String(t.count)} hint="Paid, not cancelled" />
        <Card label="Customers paid" value={pounds(t.total)} hint="Items and delivery" />
        <Card label="Your commission" value={pounds(t.commission)} hint="Grown Nearby’s income" />
        <Card label="Owed to sellers" value={pounds(t.net)} hint="Items less commission, plus delivery" />
        <Card label="Item sales" value={pounds(t.items)} />
        <Card label="Delivery charges" value={pounds(t.delivery)} hint="Passed to sellers" />
        <Card label="Paid out to sellers" value={pounds(t.paidOut)} hint="Completed orders" />
        <Card label="Refunded" value={pounds(t.refundTotal)} hint={`${t.refundCount} order${t.refundCount === 1 ? "" : "s"}`} />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">By seller</h2>
        {sellers.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-green-50 p-6">No paid orders in this period.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-green-100 print:overflow-visible">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-green-50 text-green-900">
                <tr>
                  <th className="px-3 py-3 font-semibold">Seller</th>
                  <th className="px-3 py-3 text-right font-semibold">Orders</th>
                  <th className="px-3 py-3 text-right font-semibold">Order total</th>
                  <th className="px-3 py-3 text-right font-semibold">Commission</th>
                  <th className="px-3 py-3 text-right font-semibold">Owed to seller</th>
                  <th className="px-3 py-3 text-right font-semibold">Refunded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {sellers.map((s) => (
                  <tr key={s.shop}>
                    <td className="px-3 py-2 font-semibold">{s.shop}</td>
                    <td className="px-3 py-2 text-right">{s.count}</td>
                    <td className="px-3 py-2 text-right">{pounds(s.total)}</td>
                    <td className="px-3 py-2 text-right">{pounds(s.commission)}</td>
                    <td className="px-3 py-2 text-right">{pounds(s.net)}</td>
                    <td className="px-3 py-2 text-right">{pounds(s.refunded)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">Orders in this period</h2>
        {orders.length === 0 ? null : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-green-100 print:overflow-visible">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-green-50 text-green-900">
                <tr>
                  <th className="px-3 py-3 font-semibold">Order</th>
                  <th className="px-3 py-3 font-semibold">Date paid</th>
                  <th className="px-3 py-3 font-semibold">Seller</th>
                  <th className="px-3 py-3 text-right font-semibold">Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Commission</th>
                  <th className="px-3 py-3 text-right font-semibold">Owed to seller</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {shown.map((o) => {
                  const sale = isSale(o);
                  return (
                    <tr key={o.id} className={sale ? "" : "text-green-900/60"}>
                      <td className="px-3 py-2 font-semibold">#{o.number}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{londonStamp(o.paid_at)}</td>
                      <td className="px-3 py-2">{o.shops.name}</td>
                      <td className="px-3 py-2 text-right">{pounds(o.total_pence)}</td>
                      <td className="px-3 py-2 text-right">{sale ? pounds(o.commission_pence) : "–"}</td>
                      <td className="px-3 py-2 text-right">{sale ? pounds(o.seller_amount_pence) : "–"}</td>
                      <td className="px-3 py-2">{orderStatus(o)}</td>
                      <td className="px-3 py-2">{payoutStatus(o)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {orders.length > shown.length && (
          <p className="mt-2 text-sm text-green-900/70 print:hidden">Showing the first {shown.length} of {orders.length}. The CSV has all of them.</p>
        )}
      </section>

      <p className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-900/80">
        Orders are included by the date they were paid, in UK time. Stripe’s card processing fees, which Grown Nearby currently pays, are not in this report. Take those from your Stripe reports for your accounts. This is a record, not tax advice, so please check with your accountant how to treat it.
      </p>
    </main>
  );
}
