import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSeller } from "@/lib/seller";
import { business } from "@/lib/business";
import { formatDate, methodLabel } from "@/lib/orders";
import PrintButton from "@/components/PrintButton";

export const metadata: Metadata = { title: "Delivery note – Grown Nearby", robots: { index: false, follow: false } };

type Params = Promise<{ id: string }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function DeliveryNotePage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <NoteContent params={params} />
    </Suspense>
  );
}

type Row = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  shop_id: string;
  created_at: string;
  delivery_method: string;
  courier: string | null;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string | null;
  delivery_postcode: string | null;
  note: string | null;
  order_items: { id: number; title: string; unit: string; quantity: number; allergens: string | null }[];
};

async function NoteContent({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { supabase, userId, shop } = await getSeller();
  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href={`/login?next=/dashboard/orders/${id}/note`} className="font-semibold text-green-700 underline">sign in</Link>.
        </p>
      </main>
    );
  }
  if (!shop) notFound();

  const { data } = await supabase
    .from("orders")
    .select(
      "id,number,status,payment_status,shop_id,created_at,delivery_method,courier,buyer_name,buyer_phone,delivery_address,delivery_postcode,note,order_items(id,title,unit,quantity,allergens)"
    )
    .eq("id", id)
    .maybeSingle();
  const o = data as unknown as Row | null;
  if (!o || o.shop_id !== shop.id || o.payment_status !== "paid") notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard/orders" className="text-green-700 underline">← Back to orders</Link>
        <PrintButton label="Print delivery note" />
      </div>

      <article className="rounded-2xl border border-green-200 p-6 sm:p-10 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-green-200 pb-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Delivery note</h1>
            <p className="mt-1 text-green-900/70">Order #{o.number} · {formatDate(o.created_at)}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-bold">{shop.name}</p>
            <p className="text-green-900/70">Birmingham {shop.area}</p>
            <p className="text-green-900/70">Sold through {business.tradingName}</p>
          </div>
        </header>

        <dl className="grid gap-x-8 gap-y-4 border-b border-green-200 py-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-green-900/70">For</dt>
            <dd className="text-base font-semibold">{o.buyer_name}</dd>
            <dd>{o.buyer_phone}</dd>
          </div>
          <div>
            <dt className="text-green-900/70">{methodLabel(o.delivery_method, o.courier)}</dt>
            <dd className="text-base font-semibold break-words">
              {o.delivery_address ? `${o.delivery_address}, ${o.delivery_postcode}` : "Collected from the seller"}
            </dd>
          </div>
        </dl>

        <h2 className="mt-6 text-lg font-bold">In this order</h2>
        <ul className="mt-3 divide-y divide-green-100 rounded-xl border border-green-200">
          {o.order_items.map((i) => (
            <li key={i.id} className="p-4">
              <p className="text-base font-semibold">{i.quantity} × {i.title} <span className="font-normal text-green-900/70">({i.unit})</span></p>
              <p className="mt-1 text-sm">
                <span className="font-semibold">Allergens:</span> {i.allergens ?? "not recorded. Check the product label and your listing."}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-6 rounded-xl border-2 border-green-900 p-4 text-sm">
          <strong>Allergy information.</strong> The allergens for each item are listed above. If anyone eating this food has an allergy, please check them before eating, and ask us if you are unsure.
        </p>

        {o.note && <p className="mt-4 break-words rounded-xl bg-green-50 p-4 text-sm"><strong>Note from the buyer:</strong> {o.note}</p>}

        <p className="mt-8 border-t border-green-200 pt-4 text-xs text-green-900/70">
          Please include this note with the food when you hand it over or deliver it, so the buyer has the allergen information at the time they receive it.
        </p>
      </article>
    </main>
  );
}
