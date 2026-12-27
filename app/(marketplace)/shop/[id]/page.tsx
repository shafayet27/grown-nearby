import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { CARD_SELECT, describeOption, type DeliveryOption } from "@/lib/shop";
import ListingCard, { type CardListing } from "@/components/ListingCard";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Shop – Grown Nearby" };

type Params = Promise<{ id: string }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ShopPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={<PageSkeleton variant="grid" />}
    >
      <ShopContent params={params} />
    </Suspense>
  );
}

type Shop = {
  id: string;
  name: string;
  description: string | null;
  area: string;
  suspended_at: string | null;
  paused_at: string | null;
  delivery_options: DeliveryOption[];
};

async function ShopContent({ params }: { params: Params }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { data } = await supabase
    .from("shops")
    .select("id,name,description,area,suspended_at,paused_at,delivery_options(id,method,fee_pence,courier,notes)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const shop = data as unknown as Shop;

  if (shop.suspended_at || shop.paused_at) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-green-900">{shop.suspended_at ? "This shop isn’t available right now" : "This shop is taking a break"}</h1>
        <p className="mt-2 text-green-900/80">Have a look at what other sellers near you have to offer.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">Browse listings</Link>
      </main>
    );
  }

  const { data: listingData } = await supabase
    .from("listings")
    .select(CARD_SELECT)
    .eq("shop_id", id)
    .eq("active", true)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  const listings = (listingData ?? []) as unknown as CardListing[];

  // Courier only applies to items that keep without refrigeration
  const hasKeepers = listings.some((l) => l.courier_allowed);
  const options = (shop.delivery_options ?? []).filter((o) => o.method !== "courier" || hasKeepers);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-green-900/70">
        <Link href="/" className="hover:underline">Home</Link>
        {" / "}
        <span>{shop.name}</span>
      </nav>

      <section className="rounded-3xl bg-green-50 p-6 sm:p-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div
            aria-hidden="true"
            className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-green-700 text-4xl font-extrabold text-white sm:h-24 sm:w-24 sm:text-5xl"
          >
            {shop.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-extrabold text-green-900 sm:text-4xl">{shop.name}</h1>
            <p className="mt-1 text-green-900/80">
              Birmingham {shop.area} · {listings.length} item{listings.length === 1 ? "" : "s"} for sale
            </p>
          </div>
        </div>

        {shop.description && <p className="mt-5 max-w-3xl break-words text-green-900/90">{shop.description}</p>}

        {options.length > 0 && (
          <div className="mt-5">
            <h2 className="text-sm font-bold text-green-900">How you can get it</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {options.map((o) => {
                const d = describeOption(o);
                return (
                  <li key={o.id} className="rounded-full bg-white px-4 py-1.5 text-sm">
                    <span className="font-semibold">{d.title}</span>
                    <span className="text-green-900/70"> · {d.fee}</span>
                    {o.notes && <span className="text-green-900/70"> · {o.notes}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <h2 className="mt-8 text-2xl font-bold">Everything from {shop.name}</h2>

      {listings.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-green-50 p-6">
          Nothing is listed right now. Check back soon, or <Link href="/" className="font-semibold text-green-700 underline">browse other sellers</Link>.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {listings.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </main>
  );
}
