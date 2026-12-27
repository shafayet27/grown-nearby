import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { stripeTestMode } from "@/lib/stripe";
import CommissionForm from "@/components/CommissionForm";
import ClearRecordsForm from "@/components/ClearRecordsForm";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Settings – Admin – Grown Nearby" };

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={<PageSkeleton variant="page" />}
    >
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const { data } = await supabase.from("platform_settings").select("commission_percent").maybeSingle();
  const current = data ? Number(data.commission_percent) : 10;
  const test = stripeTestMode();
  const { data: expiredRows, error: expiredError } = await supabase.rpc("admin_expired_records");
  const expired = (expiredRows as { accounts: number; orders: number; requests: number }[] | null)?.[0];
  const due = expired ? expired.accounts + expired.orders + expired.requests : 0;
  const indexing = process.env.ALLOW_INDEXING === "true";

  const card = "rounded-2xl border border-green-100 p-5";

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Settings</h1>

      <div className="mt-6 space-y-6">
        <section className={card}>
          <h2 className="text-lg font-bold">Commission</h2>
          <p className="text-sm text-green-900/70">
            Grown Nearby keeps this percentage of the item price on each order. Delivery charges always go to the seller. A change only applies to orders placed from now on, so existing orders keep the percentage they were placed with.
          </p>
          <CommissionForm current={current} />
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">Old records</h2>
          <p className="text-sm text-green-900/70">
            Our privacy policy says personal details in records are kept for seven years. Check here once a year. Amounts, dates and items are kept, so your totals don’t change.
          </p>
          {expiredError || !expired ? (
            <p className="mt-3 text-sm text-red-800">We couldn’t check the records. Make sure stage17.sql has been run in Supabase.</p>
          ) : due === 0 ? (
            <p className="mt-3 text-sm font-semibold">Nothing to clear yet.</p>
          ) : (
            <>
              <p className="mt-3 text-sm font-semibold">
                Past seven years: {expired.accounts} closed accounts, {expired.orders} orders with contact details, {expired.requests} removal requests.
              </p>
              <ClearRecordsForm />
            </>
          )}
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">System status</h2>
          <dl className="mt-3 divide-y divide-green-100 text-sm">
            <div className="flex justify-between gap-4 py-2">
              <dt>Payments</dt>
              <dd className="font-semibold">{test ? "Stripe test mode (no real money)" : "Stripe live mode"}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt>Search engines</dt>
              <dd className="font-semibold">{indexing ? "Allowed to list the site" : "Blocked (test site)"}</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
