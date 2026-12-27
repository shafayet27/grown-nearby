import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { CARD_SELECT, categories, mainCategories, meatTypes } from "@/lib/shop";
import ListingCard, { type CardListing } from "@/components/ListingCard";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Browse – Grown Nearby" };

// Search and category results. Visitors never see "/browse" in the address bar: next.config.ts
// shows this page for addresses such as /?q=eggs or /?main=organic.
type SearchParams = Promise<{ q?: string; cat?: string; sub?: string; main?: string; organic?: string }>;

export default function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton variant="grid" />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { q, cat, sub, main, organic } = await searchParams;

  // "?organic=1" is the old way of asking for organic, so old links keep working
  const mainKey = organic === "1" ? "organic" : main;
  const activeMain = mainCategories.find((m) => m.slug === mainKey);
  const activeCat = cat && categories.includes(cat) ? cat : undefined;
  const activeSub = activeCat === "Meat" && sub && meatTypes.includes(sub) ? sub : undefined;

  let query = supabase
    .from("listings")
    .select(CARD_SELECT)
    .eq("active", true)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (q) query = query.ilike("title", `%${q.replace(/[%,]/g, "")}%`);
  if (activeCat) query = query.eq("category", activeCat);
  if (activeSub) query = query.eq("subcategory", activeSub);
  if (activeMain?.slug === "organic") query = query.eq("organic_verified", true);
  else if (activeMain) query = query.eq("source", activeMain.slug);

  const { data, error } = await query;
  // Only show listings that have a real photo
  const listings = ((data ?? []) as unknown as CardListing[]).filter((l) => (l.listing_images ?? []).length > 0);
  // Nothing valid to filter by: show the home page instead
  if (!q && !activeCat && !activeMain) redirect("/");

  // Builds a link that keeps the other filters and changes the ones given
  const link = (changes: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const merged: Record<string, string | undefined> = { q, main: activeMain?.slug, cat: activeCat, sub: activeSub, ...changes };
    Object.entries(merged).forEach(([k, v]) => v && sp.set(k, v));
    const s = sp.toString();
    return s ? `/?${s}` : "/";
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${
      active ? "border-green-700 bg-green-700 text-white" : "border-green-200 bg-white hover:bg-green-50"
    }`;

  const heading = q ? `Results for “${q}”` : activeSub ? `${activeSub} meat` : activeCat ? activeCat : activeMain!.label;
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <nav aria-label="Main categories" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ main: undefined })} className={chip(!activeMain)}>All</Link>
        {mainCategories.map((m) => (
          <Link key={m.slug} href={link({ main: activeMain?.slug === m.slug ? undefined : m.slug })} className={chip(activeMain?.slug === m.slug)}>
            {m.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{heading}</h1>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/categories" className="font-semibold text-green-700 underline">All categories</Link>
          <Link href="/" className="font-semibold text-green-700 underline">Clear</Link>
        </div>
      </div>

      {activeCat === "Meat" && (
        <nav aria-label="Types of meat" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          <Link href={link({ sub: undefined })} className={chip(!activeSub)}>All meat</Link>
          {meatTypes.map((m) => (
            <Link key={m} href={link({ sub: activeSub === m ? undefined : m })} className={chip(activeSub === m)}>{m}</Link>
          ))}
        </nav>
      )}

      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">Couldn’t load listings: {error.message}</p>}

      <p className="mt-2 text-sm text-green-900/70">{listings.length} listing{listings.length === 1 ? "" : "s"}</p>

      {listings.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {listings.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      ) : (
        !error && (
          <div className="mt-6 rounded-3xl bg-green-50 p-8 text-center sm:p-12">
            <h2 className="text-2xl font-bold">Nothing here yet</h2>
            <p className="mx-auto mt-2 max-w-md text-green-900/80">
              No one is selling this yet. Could it be you? Opening a shop takes a few minutes.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/sell" className="rounded-full bg-green-700 px-7 py-3 font-semibold text-white hover:bg-green-800">Sell on Grown Nearby</Link>
              <Link href="/" className="rounded-full border-2 border-green-700 px-7 py-3 font-semibold text-green-700 hover:bg-green-100">Back to the home page</Link>
            </div>
          </div>
        )
      )}
    </main>
  );
}
