import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSeller, loadPayouts } from "@/lib/seller";
import { summarise } from "@/lib/earnings";
import { formatDate } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import { stripeTestMode } from "@/lib/stripe";
import { openStripeDashboard, startPayoutSetup } from "@/app/dashboard/payouts/actions";
import { retryPayout } from "@/app/orders/actions";

export const metadata: Metadata = { title: "Payments – Grown Nearby" };

type SearchParams = Promise<{ payouts?: string; detail?: string }>;

export default function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading payments…</p>
        </main>
      }
    >
      <PaymentsContent searchParams={searchParams} />
    </Suspense>
  );
}

type Row = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  total_pence: number;
  seller_amount_pence: number;
  commission_pence: number;
  commission_percent: number;
  payout_status: string;
  created_at: string;
};

function Card({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-green-100 p-4">
      <p className="text-sm text-green-900/70">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-green-900 sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-green-900/60">{hint}</p>
    </div>
  );
}

async function PaymentsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { payouts: message, detail } = await searchParams;
  const { supabase, shop } = await getSeller();

  if (!shop) {
    return (
      <main className="px-4 py-10">
        <p>Open a shop first. <Link href="/sell/setup" className="font-semibold text-green-700 underline">Open my shop</Link></p>
      </main>
    );
  }

  const payouts = await loadPayouts(supabase, shop.id);
  const { data: settings } = await supabase.from("platform_settings").select("commission_percent").maybeSingle();
  const commissionPercent = settings ? Number(settings.commission_percent) : 10;

  const { data } = await supabase
    .from("orders")
    .select("id,number,status,payment_status,total_pence,seller_amount_pence,commission_pence,commission_percent,payout_status,created_at")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const orders = (data ?? []) as Row[];
  const money = summarise(orders);
  const completed = orders.filter((o) => o.payment_status === "paid" && o.status === "completed").slice(0, 20);

  const ready = Boolean(payouts?.payouts_enabled);

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Payments</h1>

      {message === "error" && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">
          We couldn’t reach the payment service. Please try again in a moment.
          {stripeTestMode() && detail && <span className="mt-2 block break-words text-sm">Test mode details: {detail}</span>}
        </p>
      )}
      {message === "unavailable" && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">Payments aren’t switched on yet on this site.</p>
      )}

      <section className={`mt-6 rounded-2xl p-5 ${ready ? "border border-green-100" : "border-2 border-amber-300 bg-amber-50"}`}>
        <h2 className="text-lg font-bold">{ready ? "Payouts are set up" : "Set up payouts"}</h2>
        {ready ? (
          <>
            <p className="mt-1">You’re paid when an order is completed: for collection and delivery that’s when the buyer gives you their 4-digit code. The money goes to your Stripe account, then to your bank.</p>
            <form action={openStripeDashboard} className="mt-3">
              <button className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-100">Open my Stripe dashboard</button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-1">
              {payouts?.stripe_account_id
                ? "Your payout set-up isn’t finished yet. Buyers can’t check out with your shop until it is."
                : "Buyers can’t check out with your shop until you set up payouts."}
            </p>
            <p className="mt-1 text-sm text-green-900/80">Stripe, our payment partner, checks your identity and collects your bank details. We never see them.</p>
            <form action={startPayoutSetup} className="mt-3">
              <button className="w-full rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 sm:w-auto">
                {payouts?.stripe_account_id ? "Continue payout set-up" : "Set up payouts"}
              </button>
            </form>
          </>
        )}
      </section>

      <section aria-label="Earnings" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Paid out to you" value={pounds(money.paidOut)} hint="Already sent to Stripe" />
        <Card label="Waiting to be paid out" value={pounds(money.payoutDue)} hint="Completed orders, payout in progress" />
        <Card label="In progress" value={pounds(money.inProgress)} hint="Paid by buyers, not completed yet" />
        <Card label="Commission" value={pounds(money.commission)} hint="Kept by Grown Nearby on completed orders" />
      </section>

      <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-900">
        Grown Nearby keeps {commissionPercent}% of the item price on each order. Delivery charges are all yours. You’re paid when an order is completed, which for collection and delivery means entering the buyer’s 4-digit code.
      </p>

      <section className="mt-6">
        <h2 className="text-lg font-bold">Completed orders</h2>
        {completed.length === 0 ? (
          <p className="mt-2 rounded-2xl bg-green-50 p-6">Nothing yet. Completed orders and their payouts appear here.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-green-100">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-green-50 text-green-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Order total</th>
                  <th className="px-4 py-3 text-right font-semibold">Commission</th>
                  <th className="px-4 py-3 text-right font-semibold">You receive</th>
                  <th className="px-4 py-3 font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {completed.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-semibold">#{o.number}</td>
                    <td className="px-4 py-3">{formatDate(o.created_at)}</td>
                    <td className="px-4 py-3 text-right">{pounds(o.total_pence)}</td>
                    <td className="px-4 py-3 text-right">−{pounds(o.commission_pence)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{pounds(o.seller_amount_pence)}</td>
                    <td className="px-4 py-3">
                      {o.payout_status === "paid" ? (
                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Paid out</span>
                      ) : (
                        <form action={retryPayout} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={o.id} />
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            {o.payout_status === "failed" ? "Failed" : "In progress"}
                          </span>
                          <button className="text-xs font-semibold text-green-700 underline">Retry</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
