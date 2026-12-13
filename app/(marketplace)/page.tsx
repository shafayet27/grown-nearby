import Link from "next/link";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { CARD_SELECT, categories, categoryEmoji, mainCategories, meatTypes } from "@/lib/shop";
import ListingCard, { type CardListing } from "@/components/ListingCard";

type SearchParams = Promise<{ q?: string; cat?: string; sub?: string; main?: string; organic?: string }>;

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10">
          <p className="text-green-900/70">Loading listings…</p>
        </main>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: { searchParams: SearchParams }) {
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
  const listings = (data ?? []) as unknown as CardListing[];
  const filtered = Boolean(q || activeCat || activeMain);

  // Builds a link that keeps the other filters and changes the ones given
  const link = (changes: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q,
      main: activeMain?.slug,
      cat: activeCat,
      sub: activeSub,
      ...changes,
    };
    Object.entries(merged).forEach(([k, v]) => v && sp.set(k, v));
    const s = sp.toString();
    return s ? `/?${s}` : "/";
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${
      active ? "border-green-700 bg-green-700 text-white" : "border-green-200 bg-white hover:bg-green-50"
    }`;

  const heading = q
    ? `Results for “${q}”`
    : activeSub
      ? `${activeSub} meat`
      : activeCat
        ? activeCat
        : activeMain
          ? activeMain.label
          : "Fresh this week";

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {!filtered && (
        <>
          <section className="rounded-3xl bg-green-50 px-6 py-8 sm:py-12">
            <h1 className="max-w-2xl text-3xl font-extrabold text-green-900 sm:text-5xl">
              Food grown a few streets away.
            </h1>
            <p className="mt-3 max-w-xl text-green-900/80 sm:text-lg">
              Buy eggs, veg, honey and bakes from Birmingham growers and home cooks.
            </p>
          </section>

          <h2 className="mt-8 text-center text-xl font-bold">Shop by category</h2>
          <ul className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2 md:flex-wrap md:justify-center md:overflow-visible">
            {categories.map((c) => (
              <li key={c} className="shrink-0">
                <Link href={`/?cat=${encodeURIComponent(c)}`} className="group flex w-20 flex-col items-center gap-2 text-center sm:w-24">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-green-50 text-3xl ring-2 ring-transparent group-hover:ring-green-600 sm:h-20 sm:w-20 sm:text-4xl">
                    {categoryEmoji[c]}
                  </span>
                  <span className="text-xs font-medium leading-tight sm:text-sm">{c}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Main categories */}
      <nav aria-label="Main categories" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ main: undefined })} className={chip(!activeMain)}>All</Link>
        {mainCategories.map((m) => (
          <Link key={m.slug} href={link({ main: activeMain?.slug === m.slug ? undefined : m.slug })} className={chip(activeMain?.slug === m.slug)}>
            {m.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{heading}</h2>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/categories" className="font-semibold text-green-700 underline">All categories</Link>
          {filtered && <Link href="/" className="font-semibold text-green-700 underline">Clear</Link>}
        </div>
      </div>

      {/* Meat types */}
      {activeCat === "Meat" && (
        <nav aria-label="Types of meat" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          <Link href={link({ sub: undefined })} className={chip(!activeSub)}>All meat</Link>
          {meatTypes.map((m) => (
            <Link key={m} href={link({ sub: activeSub === m ? undefined : m })} className={chip(activeSub === m)}>{m}</Link>
          ))}
        </nav>
      )}

      {activeCat && !activeSub && activeCat !== "Meat" && (
        <p className="mt-1 text-sm text-green-900/70">
          {categoryEmoji[activeCat]} {activeCat}
        </p>
      )}

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">Couldn’t load listings: {error.message}</p>
      )}

      <p className="mt-2 text-sm text-green-900/70">
        {listings.length} listing{listings.length === 1 ? "" : "s"}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
        {listings.map((l) => (
          <ListingCard key={l.id} l={l} />
        ))}
      </div>

      {!error && listings.length === 0 && (
        <p className="mt-6">No listings match. Try a different category or clear the filters.</p>
      )}
    </main>
  );
}
