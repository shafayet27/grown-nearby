import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/auth/server";
import { CARD_SELECT } from "@/lib/shop";
import ListingCard, { type CardListing } from "@/components/ListingCard";

export const metadata: Metadata = { title: "My favourites – Grown Nearby" };

export default function FavouritesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10">
          <p className="text-green-900/70">Loading your favourites…</p>
        </main>
      }
    >
      <FavouritesContent />
    </Suspense>
  );
}

async function FavouritesContent() {
  await connection();
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-green-900">Your favourites</h1>
        <p className="mt-2 text-green-900/80">Sign in to see the food you’ve saved.</p>
        <Link href="/login?next=/favourites" className="mt-6 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
          Sign in
        </Link>
      </main>
    );
  }

  const { data } = await supabase
    .from("favourites")
    .select(`created_at,listings(${CARD_SELECT})`)
    .order("created_at", { ascending: false });

  // A saved listing that has since been removed or hidden simply doesn't show
  const rows = (data ?? []) as unknown as { listings: CardListing | null }[];
  const listings = rows.map((r) => r.listings).filter((l): l is CardListing => Boolean(l));

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <h1 className="font-display text-3xl font-semibold text-green-900 sm:text-4xl">Your favourites</h1>
      <p className="mt-1 text-green-900/70">
        {listings.length === 0 ? "Nothing saved yet." : `${listings.length} saved item${listings.length === 1 ? "" : "s"}.`}
      </p>

      {listings.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-green-50 p-8 text-center">
          <p className="font-display text-xl font-semibold text-green-900">Tap the heart on anything you like</p>
          <p className="mt-1 text-green-900/80">We’ll keep it here so you can find it again.</p>
          <Link href="/" className="mt-5 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
            Browse what’s fresh
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {listings.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </main>
  );
}
