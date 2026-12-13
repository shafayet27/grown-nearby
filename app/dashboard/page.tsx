import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { signOut } from "@/app/auth/actions";
import { getSeller, loadPayouts } from "@/lib/seller";
import { summarise } from "@/lib/earnings";
import { formatDate, statusInfo } from "@/lib/orders";
import { pounds } from "@/lib/shop";

export const metadata: Metadata = { title: "Shop manager – Grown Nearby" };

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}

type OrderRow = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  delivery_method: string;
  total_pence: number;
  seller_amount_pence: number;
  commission_pence: number;
  payout_status: string;
  created_at: string;
  buyer_name: string;
};

type ListingRow = {
  id: string;
  title: string;
  status: string;
  active: boolean;
  review_note: string | null;
  listing_images: { url: string }[];
};

function Stat({ label, value, hint, href, tone }: { label: string; value: string; hint?: string; href?: string; tone?: "alert" }) {
  const inner = (
    <div className={`h-full rounded-2xl border p-4 ${tone === "alert" ? "border-pink-300 bg-pink-50" : "border-green-100 bg-white"} ${href ? "hover:shadow-md" : ""}`}>
      <p className="text-sm text-green-900/70">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-green-900 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-green-900/60">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

async function OverviewContent() {
  await connection();
  const { supabase, userId, email, fullName, shop } = await getSeller();

  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href="/login" className="font-semibold text-green-700 underline">sign in</Link>.
        </p>
      </main>
    );
  }

  // Buyers (no shop yet) get a simple account page
  if (!shop) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold text-green-900">My account</h1>
            <p className="text-sm text-green-900/70">
              {fullName ? `Hello, ${fullName}. ` : ""}{email ? `Signed in as ${email}` : ""}
            </p>
          </div>
          <form action={signOut}>
            <button className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-50">Sign out</button>
          </form>
        </div>
        <Link href="/orders" className="mt-6 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
          My orders
        </Link>
        <section className="mt-8 rounded-2xl bg-green-50 p-6">
          <h2 className="text-xl font-bold">Want to sell your food?</h2>
          <p className="mt-1">Open a shop in a few minutes and start selling to people in Birmingham.</p>
          <Link href="/sell/setup" className="mt-4 inline-block rounded-full border-2 border-green-700 px-6 py-3 font-semibold text-green-700 hover:bg-green-100">
            Open my shop
          </Link>
        </section>
      </main>
    );
  }

  const payouts = await loadPayouts(supabase, shop.id);

  const { data: orderData } = await supabase
    .from("orders")
    .select("id,number,status,payment_status,delivery_method,total_pence,seller_amount_pence,commission_pence,payout_status,created_at,buyer_name")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const orders = (orderData ?? []) as OrderRow[];
  const money = summarise(orders);

  const { data: listingData } = await supabase
    .from("listings")
    .select("id,title,status,active,review_note,listing_images(url)")
    .eq("shop_id", shop.id);
  const listings = (listingData ?? []) as unknown as ListingRow[];
  const live = listings.filter((l) => l.status === "approved" && l.active).length;
  const waiting = listings.filter((l) => l.status === "pending").length;
  const rejected = listings.filter((l) => l.status === "rejected");

  const { data: isAdmin } = await supabase.rpc("is_admin");

  const steps = [
    { done: true, text: "Open your shop" },
    { done: Boolean(payouts?.payouts_enabled), text: "Set up payouts so you can be paid", href: "/dashboard/payments" },
    { done: listings.length > 0, text: "Add your first listing", href: "/dashboard/listings/new" },
    { done: listings.some((l) => l.listing_images.length > 0), text: "Add photos to a listing", href: "/dashboard/listings" },
    { done: listings.some((l) => l.status === "approved"), text: "Get a listing approved", href: "/dashboard/listings" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const attention: { text: string; href: string }[] = [];
  if (!payouts?.payouts_enabled) attention.push({ text: "Buyers can’t check out with your shop until you set up payouts.", href: "/dashboard/payments" });
  if (money.failedPayouts > 0) attention.push({ text: `${money.failedPayouts} payout${money.failedPayouts === 1 ? "" : "s"} didn’t go through. Retry from Payments.`, href: "/dashboard/payments" });
  rejected.forEach((l) => attention.push({ text: `“${l.title}” wasn’t approved${l.review_note ? `: ${l.review_note}` : "."}`, href: `/dashboard/listings/${l.id}` }));

  const recent = orders.filter((o) => o.payment_status === "paid").slice(0, 5);

  return (
    <main className="px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">
            {fullName ? `Welcome back, ${fullName.split(" ")[0]}` : "Welcome back"}
          </h1>
          <p className="text-green-900/70">{shop.name} · Birmingham {shop.area}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/shop/${shop.id}`} className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-50">
            View shop
          </Link>
          <Link href="/dashboard/listings/new" className="rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
            Add a listing
          </Link>
        </div>
      </div>

      {isAdmin && (
        <p className="mt-4">
          <Link href="/admin" className="font-semibold text-green-700 underline">Review listings (admin)</Link>
        </p>
      )}

      {attention.length > 0 && (
        <section aria-label="Needs your attention" className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
          <h2 className="font-bold">Needs your attention</h2>
          <ul className="mt-2 space-y-1.5">
            {attention.map((a) => (
              <li key={a.text}>
                <Link href={a.href} className="underline">{a.text}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Orders" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="New orders" value={String(money.newOrders)} hint="Waiting for you to confirm" href="/dashboard/orders" tone={money.newOrders > 0 ? "alert" : undefined} />
        <Stat label="To fulfil" value={String(money.toFulfil)} hint="Confirmed or ready" href="/dashboard/orders" />
        <Stat label="Live listings" value={String(live)} hint={waiting > 0 ? `${waiting} waiting for approval` : "Visible to buyers"} href="/dashboard/listings" />
        <Stat label="Completed orders" value={String(money.completedCount)} href="/dashboard/orders" />
      </section>

      <section aria-label="Money" className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Paid out to you" value={pounds(money.paidOut)} hint="Sent to your Stripe account" href="/dashboard/payments" />
        <Stat label="On its way" value={pounds(money.inProgress + money.payoutDue)} hint="Paid by buyers, not yet paid out" href="/dashboard/payments" />
        <Stat label="Commission so far" value={pounds(money.commission)} hint="Kept by Grown Nearby" href="/dashboard/payments" />
        <Stat label="Orders in total" value={String(orders.filter((o) => o.payment_status === "paid").length)} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-2xl border border-green-100 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Recent orders</h2>
            <Link href="/dashboard/orders" className="text-sm font-semibold text-green-700 underline">See all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-3 text-green-900/80">No orders yet. They’ll appear here as soon as someone buys from you.</p>
          ) : (
            <ul className="mt-3 divide-y divide-green-100">
              {recent.map((o) => {
                const chip = statusInfo(o.status, o.delivery_method);
                return (
                  <li key={o.id}>
                    <Link href="/dashboard/orders" className="flex items-center justify-between gap-3 py-3 hover:bg-green-50">
                      <span className="min-w-0">
                        <span className="block font-semibold">Order #{o.number} · {o.buyer_name}</span>
                        <span className="block text-sm text-green-900/70">{formatDate(o.created_at)}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-semibold">{pounds(o.total_pence)}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${chip.cls}`}>{chip.text}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {doneCount < steps.length && (
          <section className="rounded-2xl border border-green-100 p-5">
            <h2 className="text-lg font-bold">Get set up</h2>
            <p className="mt-1 text-sm text-green-900/70">{doneCount} of {steps.length} done</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-green-100" aria-hidden="true">
              <div className="h-full rounded-full bg-green-700" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-3">
              {steps.map((s) => (
                <li key={s.text} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-green-700 text-white" : "border-2 border-green-300"}`}
                  >
                    {s.done ? "✓" : ""}
                  </span>
                  {s.done || !s.href ? (
                    <span className={s.done ? "text-green-900/60 line-through" : ""}>{s.text}</span>
                  ) : (
                    <Link href={s.href} className="font-semibold text-green-700 underline">{s.text}</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
