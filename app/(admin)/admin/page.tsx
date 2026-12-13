import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { formatDate, statusInfo, withinLastDays } from "@/lib/orders";
import { pounds } from "@/lib/shop";

export const metadata: Metadata = { title: "Admin – Grown Nearby" };

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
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
  commission_pence: number;
  payout_status: string;
  created_at: string;
  shops: { name: string };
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
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const { data: orderData } = await supabase
    .from("orders")
    .select("id,number,status,payment_status,delivery_method,total_pence,commission_pence,payout_status,created_at,shops(name)")
    .order("created_at", { ascending: false })
    .limit(500);
  const orders = (orderData ?? []) as unknown as OrderRow[];

  const paid = orders.filter((o) => o.payment_status === "paid" || o.payment_status === "refunded");
  const live = orders.filter((o) => o.payment_status === "paid" && o.status !== "cancelled");
  const completed = live.filter((o) => o.status === "completed");
  const lastWeek = live.filter((o) => withinLastDays(o.created_at, 7));

  const failedPayouts = orders.filter((o) => o.status === "completed" && o.payout_status === "failed").length;
  const refundsPending = orders.filter((o) => o.status === "cancelled" && o.payment_status === "paid").length;
  const attentionCount = failedPayouts + refundsPending;

  const sum = (list: OrderRow[], f: (o: OrderRow) => number) => list.reduce((s, o) => s + f(o), 0);

  const { count: pendingListings } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending");
  const { count: liveListings } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "approved")
    .eq("active", true);
  const { count: shopCount } = await supabase.from("shops").select("id", { count: "exact", head: true });
  const { count: payoutReady } = await supabase
    .from("shop_payouts")
    .select("shop_id", { count: "exact", head: true })
    .eq("payouts_enabled", true);

  const attention: { text: string; href: string }[] = [];
  if ((pendingListings ?? 0) > 0) attention.push({ text: `${pendingListings} listing${pendingListings === 1 ? "" : "s"} waiting for approval`, href: "/admin/listings" });
  if (failedPayouts > 0) attention.push({ text: `${failedPayouts} seller payout${failedPayouts === 1 ? "" : "s"} failed`, href: "/admin/orders?view=attention" });
  if (refundsPending > 0) attention.push({ text: `${refundsPending} refund${refundsPending === 1 ? "" : "s"} not completed`, href: "/admin/orders?view=attention" });

  const recent = orders.filter((o) => o.payment_status === "paid").slice(0, 8);

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Overview</h1>
      <p className="text-green-900/70">How Grown Nearby is doing.</p>

      {attention.length > 0 ? (
        <section aria-label="Needs attention" className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
          <h2 className="font-bold">Needs attention</h2>
          <ul className="mt-2 space-y-1.5">
            {attention.map((a) => (
              <li key={a.text}>
                <Link href={a.href} className="underline">{a.text}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-6 rounded-2xl bg-green-50 p-4">Nothing needs your attention right now.</p>
      )}

      <section aria-label="Sales" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total sales" value={pounds(sum(live, (o) => o.total_pence))} hint={`${live.length} paid order${live.length === 1 ? "" : "s"}`} href="/admin/orders" />
        <Stat label="Last 7 days" value={pounds(sum(lastWeek, (o) => o.total_pence))} hint={`${lastWeek.length} order${lastWeek.length === 1 ? "" : "s"}`} />
        <Stat label="Commission earned" value={pounds(sum(completed, (o) => o.commission_pence))} hint="On completed orders" />
        <Stat label="Commission to come" value={pounds(sum(live.filter((o) => o.status !== "completed"), (o) => o.commission_pence))} hint="On orders still in progress" />
      </section>

      <section aria-label="Marketplace" className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sellers" value={String(shopCount ?? 0)} hint={`${payoutReady ?? 0} ready to be paid`} href="/admin/sellers" />
        <Stat label="Live listings" value={String(liveListings ?? 0)} href="/admin/listings" />
        <Stat label="Waiting for approval" value={String(pendingListings ?? 0)} href="/admin/listings" tone={(pendingListings ?? 0) > 0 ? "alert" : undefined} />
        <Stat label="Needs attention" value={String(attentionCount)} hint="Failed payouts and refunds" href="/admin/orders?view=attention" tone={attentionCount > 0 ? "alert" : undefined} />
      </section>

      <section className="mt-6 rounded-2xl border border-green-100 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Latest orders</h2>
          <Link href="/admin/orders" className="text-sm font-semibold text-green-700 underline">See all</Link>
        </div>
        {recent.length === 0 ? (
          <p className="mt-3 text-green-900/80">No paid orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-green-100">
            {recent.map((o) => {
              const chip = statusInfo(o.status, o.delivery_method);
              return (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block font-semibold">Order #{o.number} · {o.shops.name}</span>
                    <span className="block text-sm text-green-900/70">{formatDate(o.created_at)}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-semibold">{pounds(o.total_pence)}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${chip.cls}`}>{chip.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-green-900/60">Based on the latest 500 orders. {paid.length} of them were paid.</p>
      </section>
    </main>
  );
}
