import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/orders";
import ReviewForm, { type PendingListing } from "@/components/ReviewForm";

export const metadata: Metadata = { title: "Listings – Admin – Grown Nearby" };

export default function AdminListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <ListingsContent />
    </Suspense>
  );
}

type Reviewed = {
  id: string;
  title: string;
  status: string;
  review_note: string | null;
  reviewed_at: string | null;
  organic_verified: boolean;
  shops: { name: string };
};

async function ListingsContent() {
  await connection();
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const { data } = await supabase
    .from("listings")
    .select(
      "id,title,description,category,subcategory,source,price_pence,unit,allergens,is_perishable,is_organic,organic_cert_ref,shops(name,area),listing_images(url,position)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  const pending = (data ?? []) as unknown as PendingListing[];

  const { data: doneData } = await supabase
    .from("listings")
    .select("id,title,status,review_note,reviewed_at,organic_verified,shops(name)")
    .in("status", ["approved", "rejected"])
    .not("reviewed_at", "is", null)
    .order("reviewed_at", { ascending: false })
    .limit(15);
  const reviewed = (doneData ?? []) as unknown as Reviewed[];

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Listings to review</h1>
      <p className="mt-1 text-green-900/70">
        {pending.length === 0 ? "Nothing waiting. All caught up." : `${pending.length} waiting, oldest first.`}
      </p>

      <div className="mt-6 space-y-5">
        {pending.map((l) => (
          <ReviewForm key={l.id} l={l} />
        ))}
      </div>

      {reviewed.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">Recently reviewed</h2>
          <ul className="mt-3 divide-y divide-green-100 rounded-2xl border border-green-100">
            {reviewed.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
                <span className="min-w-0">
                  {l.status === "approved" ? (
                    <Link href={`/listing/${l.id}`} className="font-semibold hover:underline">{l.title}</Link>
                  ) : (
                    <span className="font-semibold">{l.title}</span>
                  )}
                  <span className="block text-sm text-green-900/70">
                    {l.shops.name}{l.reviewed_at ? ` · ${formatDate(l.reviewed_at)}` : ""}
                    {l.status === "rejected" && l.review_note ? ` · ${l.review_note}` : ""}
                    {l.organic_verified ? " · organic verified" : ""}
                  </span>
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${l.status === "approved" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                  {l.status === "approved" ? "Approved" : "Rejected"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
