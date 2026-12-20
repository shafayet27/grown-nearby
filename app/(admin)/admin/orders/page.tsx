import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { formatDate, statusInfo } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import { adminCompleteOrder, adminRetryPayout, adminRetryRefund } from "@/app/admin/actions";
import ModerationForm from "@/components/ModerationForm";

export const metadata: Metadata = { title: "Orders – Admin – Grown Nearby" };

type SearchParams = Promise<{ view?: string }>;

export default function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading orders…</p>
        </main>
      }
    >
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

type Row = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  delivery_method: string;
  total_pence: number;
  commission_pence: number;
  payout_status: string;
  buyer_name: string;
  created_at: string;
  shops: { name: string };
};

const needsAttention = (o: Row) =>
  (o.status === "completed" && o.payout_status === "failed") || (o.status === "cancelled" && o.payment_status === "paid");

const VIEWS: { key: string; label: string; test: (o: Row) => boolean }[] = [
  { key: "all", label: "All", test: () => true },
  { key: "paid", label: "Paid", test: (o) => o.payment_status === "paid" && o.status !== "cancelled" },
  { key: "unpaid", label: "Awaiting payment", test: (o) => o.payment_status === "unpaid" && o.status === "placed" },
  { key: "attention", label: "Needs attention", test: needsAttention },
  { key: "cancelled", label: "Cancelled", test: (o) => o.status === "cancelled" },
];

function paymentLabel(o: Row) {
  if (o.payment_status === "refunded") return { text: "Refunded", cls: "bg-gray-100 text-gray-700" };
  if (o.payment_status === "paid") {
    return o.status === "cancelled"
      ? { text: "Refund needed", cls: "bg-red-100 text-red-800" }
      : { text: "Paid", cls: "bg-green-100 text-green-800" };
  }
  return { text: o.status === "cancelled" ? "Cancelled" : "Awaiting payment", cls: "bg-amber-100 text-amber-900" };
}

async function OrdersContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { view: rawView } = await searchParams;
  const view = VIEWS.some((v) => v.key === rawView) ? (rawView as string) : "all";

  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const { data } = await supabase
    .from("orders")
    .select("id,number,status,payment_status,delivery_method,total_pence,commission_pence,payout_status,buyer_name,created_at,shops(name)")
    .order("created_at", { ascending: false })
    .limit(300);
  const all = (data ?? []) as unknown as Row[];
  const active = VIEWS.find((v) => v.key === view)!;
  const shown = all.filter(active.test);

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Orders</h1>
      <p className="mt-1 text-green-900/70">The latest 300 orders across every seller.</p>

      <nav aria-label="Filter orders" className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={v.key === "all" ? "/admin/orders" : `/admin/orders?view=${v.key}`}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${v.key === view ? "border-green-700 bg-green-700 text-white" : "border-green-200 hover:bg-green-50"}`}
          >
            {v.label} ({all.filter(v.test).length})
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-green-50 p-6">Nothing here.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-green-100">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="bg-green-50 text-green-900">
              <tr>
                <th className="px-3 py-3 font-semibold">Order</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Seller</th>
                <th className="px-3 py-3 font-semibold">Buyer</th>
                <th className="px-3 py-3 text-right font-semibold">Total</th>
                <th className="px-3 py-3 text-right font-semibold">Commission</th>
                <th className="px-3 py-3 font-semibold">Payment</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-100">
              {shown.map((o) => {
                const pay = paymentLabel(o);
                const st = statusInfo(o.status, o.delivery_method);
                return (
                  <tr key={o.id} className={needsAttention(o) ? "bg-amber-50" : ""}>
                    <td className="px-3 py-3 font-semibold">#{o.number}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDate(o.created_at)}</td>
                    <td className="px-3 py-3">{o.shops.name}</td>
                    <td className="px-3 py-3">{o.buyer_name}</td>
                    <td className="px-3 py-3 text-right">{pounds(o.total_pence)}</td>
                    <td className="px-3 py-3 text-right">{o.payment_status === "paid" && o.status !== "cancelled" ? pounds(o.commission_pence) : "–"}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pay.cls}`}>{pay.text}</span>
                      {o.payment_status === "paid" && o.status === "cancelled" && (
                        <form action={adminRetryRefund} className="mt-1">
                          <input type="hidden" name="id" value={o.id} />
                          <button className="text-xs font-semibold text-green-700 underline">Retry refund</button>
                        </form>
                      )}
                    </td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.text}</span></td>
                    <td className="px-3 py-3">
                      {o.status === "completed" ? (
                        o.payout_status === "paid" ? (
                          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Paid out</span>
                        ) : (
                          <form action={adminRetryPayout} className="flex items-center gap-2">
                            <input type="hidden" name="id" value={o.id} />
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              {o.payout_status === "failed" ? "Failed" : "In progress"}
                            </span>
                            <button className="text-xs font-semibold text-green-700 underline">Retry</button>
                          </form>
                        )
                      ) : o.status === "ready" && o.payment_status === "paid" && o.delivery_method !== "courier" ? (
                        <ModerationForm action={adminCompleteOrder} id={o.id} label="Complete without code" reasonLabel="Why? (kept for your records)" danger />
                      ) : (
                        "–"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
