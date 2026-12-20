import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/auth/server";
import { business } from "@/lib/business";
import { formatDate, methodLabel } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import PrintButton from "@/components/PrintButton";

export const metadata: Metadata = { title: "Receipt – Grown Nearby", robots: { index: false, follow: false } };

type Params = Promise<{ id: string }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ReceiptPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-10">
          <p className="text-green-900/70">Loading your receipt…</p>
        </main>
      }
    >
      <ReceiptContent params={params} />
    </Suspense>
  );
}

type Row = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
  delivery_method: string;
  courier: string | null;
  delivery_fee_pence: number;
  subtotal_pence: number;
  total_pence: number;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string | null;
  delivery_postcode: string | null;
  note: string | null;
  shops: { name: string; area: string };
  order_items: { id: number; title: string; unit: string; price_pence: number; quantity: number; allergens: string | null }[];
};

async function ReceiptContent({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href={`/login?next=/orders/${id}/receipt`} className="font-semibold text-green-700 underline">sign in</Link> to see this receipt.
        </p>
      </main>
    );
  }

  const { data } = await supabase
    .from("orders")
    .select(
      "id,number,status,payment_status,paid_at,created_at,delivery_method,courier,delivery_fee_pence,subtotal_pence,total_pence,buyer_id,buyer_name,buyer_phone,delivery_address,delivery_postcode,note,shops(name,area),order_items(id,title,unit,price_pence,quantity,allergens)"
    )
    .eq("id", id)
    .maybeSingle();
  const o = data as unknown as Row | null;
  if (!o || o.buyer_id !== userId) notFound();

  const { data: contacts } = await supabase.rpc("order_seller_contacts", { p_orders: [o.id] });
  const sellerPhone = ((contacts ?? []) as { phone: string }[])[0]?.phone ?? null;

  const paid = o.payment_status === "paid" || o.payment_status === "refunded";
  const status =
    o.payment_status === "refunded" ? "Refunded" : o.status === "cancelled" ? "Cancelled" : o.payment_status === "paid" ? "Paid" : "Awaiting payment";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/orders" className="text-green-700 underline">← Back to my orders</Link>
        <PrintButton />
      </div>

      <article className="rounded-2xl border border-green-200 p-6 sm:p-10 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-green-200 pb-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Receipt</h1>
            <p className="mt-1 text-green-900/70">Order #{o.number}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-bold">{business.tradingName}</p>
            <p className="text-green-900/70">{business.ownerName}</p>
            <p className="text-green-900/70">{business.address}</p>
            <p className="text-green-900/70">{business.email}</p>
          </div>
        </header>

        <dl className="grid gap-x-8 gap-y-4 border-b border-green-200 py-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-green-900/70">Order date</dt>
            <dd className="font-semibold">{formatDate(o.created_at)}</dd>
          </div>
          <div>
            <dt className="text-green-900/70">Status</dt>
            <dd className="font-semibold">{status}{paid && o.paid_at ? ` · paid ${formatDate(o.paid_at)}` : ""}</dd>
          </div>
          <div>
            <dt className="text-green-900/70">Sold by</dt>
            <dd className="font-semibold">{o.shops.name} (Birmingham {o.shops.area})</dd>
          </div>
          {sellerPhone && (
            <div>
              <dt className="text-green-900/70">Seller’s contact number</dt>
              <dd className="font-semibold">{sellerPhone}</dd>
            </div>
          )}
          <div>
            <dt className="text-green-900/70">How you get it</dt>
            <dd className="font-semibold">{methodLabel(o.delivery_method, o.courier)}</dd>
          </div>
          <div>
            <dt className="text-green-900/70">Ordered by</dt>
            <dd className="font-semibold">{o.buyer_name}</dd>
            <dd>{o.buyer_phone}</dd>
          </div>
          {o.delivery_address && (
            <div>
              <dt className="text-green-900/70">Delivery address</dt>
              <dd className="font-semibold break-words">{o.delivery_address}, {o.delivery_postcode}</dd>
            </div>
          )}
        </dl>

        <table className="mt-6 w-full text-left text-sm">
          <thead className="border-b border-green-200 text-green-900/70">
            <tr>
              <th className="pb-2 font-semibold">Item</th>
              <th className="pb-2 text-right font-semibold">Qty</th>
              <th className="pb-2 text-right font-semibold">Price</th>
              <th className="pb-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-green-100">
            {o.order_items.map((i) => (
              <tr key={i.id} className="align-top">
                <td className="py-3 pr-3">
                  <span className="font-semibold">{i.title}</span>
                  <span className="block text-green-900/70">
                    <span className="font-medium">Allergens:</span> {i.allergens ?? "not recorded for this order"}
                  </span>
                </td>
                <td className="py-3 text-right">{i.quantity}</td>
                <td className="py-3 text-right whitespace-nowrap">{pounds(i.price_pence)} {i.unit}</td>
                <td className="py-3 text-right font-semibold whitespace-nowrap">{pounds(i.price_pence * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto w-full max-w-xs space-y-1 border-t border-green-200 pt-4 text-sm">
          <p className="flex justify-between"><span>Items</span><span>{pounds(o.subtotal_pence)}</span></p>
          <p className="flex justify-between">
            <span>{methodLabel(o.delivery_method, o.courier)}</span>
            <span>{o.delivery_fee_pence === 0 ? "Free" : pounds(o.delivery_fee_pence)}</span>
          </p>
          <p className="flex justify-between border-t border-green-200 pt-2 text-lg font-bold"><span>Total</span><span>{pounds(o.total_pence)}</span></p>
        </div>

        {o.note && <p className="mt-6 break-words rounded-xl bg-green-50 p-4 text-sm"><strong>Your note to the seller:</strong> {o.note}</p>}

        <footer className="mt-8 space-y-2 border-t border-green-200 pt-6 text-xs text-green-900/70">
          <p>
            Paid by card through Stripe. {business.tradingName} collects the payment on behalf of {o.shops.name}, the seller, who is responsible for this food and its delivery. If you ordered from more than one seller, your card payment covered all those orders together, and each seller has its own receipt.
          </p>
          <p>
            Fresh and made-to-order food is not covered by the usual 14-day right to cancel once the seller has confirmed your order. This does not affect your legal rights if something is wrong. See our Terms of use and Refunds and cancellations policy.
          </p>
          <p>Questions about this order? Contact the seller first, then {business.email}, and quote order #{o.number}.</p>
        </footer>
      </article>
    </main>
  );
}
