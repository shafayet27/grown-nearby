import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSeller } from "@/lib/seller";
import { statusChip } from "@/lib/listing";
import { pounds } from "@/lib/shop";
import PhotoPlaceholder from "@/components/PhotoPlaceholder";

export const metadata: Metadata = { title: "Listings – Grown Nearby" };

type SearchParams = Promise<{ view?: string }>;

export default function ListingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading listings…</p>
        </main>
      }
    >
      <ListingsContent searchParams={searchParams} />
    </Suspense>
  );
}

type Row = {
  id: string;
  title: string;
  category: string;
  subcategory: string | null;
  price_pence: number;
  unit: string;
  status: string;
  active: boolean;
  review_note: string | null;
  listing_images: { url: string; position: number }[];
};

const VIEWS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "waiting", label: "Waiting for approval" },
  { key: "hidden", label: "Hidden" },
  { key: "rejected", label: "Not approved" },
];

function matches(view: string, l: Row) {
  if (view === "live") return l.status === "approved" && l.active;
  if (view === "waiting") return l.status === "pending";
  if (view === "hidden") return l.status === "approved" && !l.active;
  if (view === "rejected") return l.status === "rejected" || l.status === "removed";
  return true;
}

async function ListingsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { view: rawView } = await searchParams;
  const view = VIEWS.some((v) => v.key === rawView) ? (rawView as string) : "all";

  const { supabase, shop } = await getSeller();
  if (!shop) {
    return (
      <main className="px-4 py-10">
        <p>Open a shop first to add listings. <Link href="/sell/setup" className="font-semibold text-green-700 underline">Open my shop</Link></p>
      </main>
    );
  }

  const { data } = await supabase
    .from("listings")
    .select("id,title,category,subcategory,price_pence,unit,status,active,review_note,listing_images(url,position)")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });
  const all = (data ?? []) as unknown as Row[];
  const shown = all.filter((l) => matches(view, l));

  return (
    <main className="px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Listings</h1>
        <Link href="/dashboard/listings/new" className="rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
          Add a listing
        </Link>
      </div>

      <nav aria-label="Filter listings" className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {VIEWS.map((v) => {
          const count = all.filter((l) => matches(v.key, l)).length;
          const active = v.key === view;
          return (
            <Link
              key={v.key}
              href={v.key === "all" ? "/dashboard/listings" : `/dashboard/listings?view=${v.key}`}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${active ? "border-green-700 bg-green-700 text-white" : "border-green-200 hover:bg-green-50"}`}
            >
              {v.label} ({count})
            </Link>
          );
        })}
      </nav>

      {all.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-green-50 p-8 text-center">
          <h2 className="text-xl font-bold">No listings yet</h2>
          <p className="mt-1">Add your first one. Our team checks every listing before it appears in the shop.</p>
          <Link href="/dashboard/listings/new" className="mt-4 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
            Add a listing
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-green-50 p-6">Nothing here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-green-100 rounded-2xl border border-green-100">
          {shown.map((l) => {
            const chip = statusChip(l);
            const photo = [...l.listing_images].sort((a, b) => a.position - b.position)[0];
            return (
              <li key={l.id}>
                <Link href={`/dashboard/listings/${l.id}`} className="flex items-center gap-3 p-3 hover:bg-green-50 sm:gap-4 sm:p-4">
                  <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-green-50 text-3xl">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <PhotoPlaceholder label="" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{l.title}</span>
                    <span className="block truncate text-sm text-green-900/70">
                      {l.category}{l.subcategory ? ` · ${l.subcategory}` : ""} · {pounds(l.price_pence)} {l.unit}
                    </span>
                    {(l.status === "rejected" || l.status === "removed") && l.review_note && <span className="block truncate text-sm text-red-700">{l.review_note}</span>}
                    {l.listing_images.length === 0 && <span className="block text-sm text-amber-800">No photos yet</span>}
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${chip.cls}`}>{chip.text}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
