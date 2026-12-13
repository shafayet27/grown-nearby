import Link from "next/link";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { CARD_SELECT, categories, categoryGroups, mainCategories, meatTypes } from "@/lib/shop";
import ListingCard, { type CardListing } from "@/components/ListingCard";

type SearchParams = Promise<{ q?: string; cat?: string; sub?: string; main?: string; organic?: string }>;

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

const mainCategoryText: Record<string, string> = {
  organic: "Certified organic food, checked by our team.",
  local_farmers: "From farms and smallholdings around Birmingham.",
  home_grown: "Grown in gardens and on allotments.",
  home_cook: "Cooked and baked at home, by people who love it.",
  our_own: "Picked by the Grown Nearby team.",
};

const mainTints = ["bg-green-800 text-white", "bg-green-700 text-white", "bg-green-600 text-white", "bg-emerald-700 text-white", "bg-teal-700 text-white"];

const sellerSteps = [
  { title: "Open your shop", text: "Create a free seller account, name your shop and add your address. It takes a few minutes, and your address stays private." },
  { title: "Add your listings", text: "Add photos, a price and the allergens for what you grow, bake or cook. We check each listing before it goes live." },
  { title: "Get orders, get paid", text: "Buyers order and pay online. You collect or deliver it yourself, and we pay you after each order is complete." },
];

const sellerBenefits = [
  { title: "You set your own prices", text: "Charge what your food is worth." },
  { title: "Collect or deliver your way", text: "Offer collection, deliver in your own car, or post items that keep." },
  { title: "No listing fees", text: "We only earn a small commission when you make a sale." },
  { title: "Payments sorted", text: "Buyers pay online and we pay you securely." },
];

const buyerSteps = [
  { title: "Browse local food", text: "Eggs, veg, honey, bakes and home-cooked meals from people nearby." },
  { title: "Order and pay securely", text: "Check the allergens, choose collection or delivery, and pay online." },
  { title: "Collect or get it delivered", text: "Pick it up from the seller, or have them bring it to your door." },
];

const trust = ["Local sellers in Birmingham", "Allergens on every listing", "Every listing checked", "Secure online payment"];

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
  // Only show listings that have a real photo
  const listings = ((data ?? []) as unknown as CardListing[]).filter((l) => (l.listing_images ?? []).length > 0);
  const filtered = Boolean(q || activeCat || activeMain);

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

  /* ------------------------------ Results view ------------------------------ */
  if (filtered) {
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

  /* ------------------------------ Home page ------------------------------ */
  return (
    <main>
      {/* Hero. To add your own photo, save it as public/images/hero.jpg */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:pt-6">
        <div
          className="relative overflow-hidden rounded-3xl"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(20,83,45,0.94) 0%, rgba(20,83,45,0.78) 50%, rgba(20,83,45,0.25) 100%), url(/images/hero.jpg), linear-gradient(135deg, #14532d 0%, #15803d 55%, #4d7c0f 100%)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="px-6 py-14 sm:px-12 sm:py-20 lg:px-16 lg:py-28">
            <p className="text-sm font-semibold text-green-100 sm:text-base">Birmingham’s local food marketplace</p>
            <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-6xl">
              Real food from people who live nearby.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-green-50 sm:text-xl">
              Eggs, veg, honey, bakes and home-cooked meals, from growers and home cooks in your neighbourhood.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#browse" className="rounded-full bg-white px-8 py-3.5 text-center font-semibold text-green-900 hover:bg-green-50">
                Browse local food
              </a>
              <Link href="/sell" className="rounded-full border-2 border-white px-8 py-3 text-center font-semibold text-white hover:bg-white/10">
                Sell on Grown Nearby
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section aria-label="Why Grown Nearby" className="mx-auto max-w-7xl px-4">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3 py-6 text-center text-sm font-semibold text-green-900 sm:grid-cols-4 sm:text-base">
          {trust.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      {/* Shop by type */}
      <section id="browse" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-6 sm:py-10">
        <h2 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Shop by who made it</h2>
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {mainCategories.map((m, i) => (
            <li key={m.slug}>
              <Link
                href={`/?main=${m.slug}`}
                className={`flex h-full min-h-32 flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${mainTints[i % mainTints.length]}`}
              >
                <span className="text-xl font-bold">{m.label}</span>
                <span className="mt-2 text-sm text-white/85">{mainCategoryText[m.slug]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Browse by category */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Browse by category</h2>
          <Link href="/categories" className="text-sm font-semibold text-green-700 underline">See all categories</Link>
        </div>
        <div className="mt-4 space-y-5">
          {categoryGroups.map((g) => (
            <div key={g.title}>
              <h3 className="text-sm font-bold text-green-900/70">{g.title}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {g.items.map((c) => (
                  <li key={c}>
                    <Link href={`/?cat=${encodeURIComponent(c)}`} className="inline-block rounded-full border border-green-200 bg-white px-4 py-2 text-sm font-medium hover:border-green-600 hover:bg-green-50">
                      {c}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Fresh this week */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <h2 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Fresh this week</h2>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">Couldn’t load listings: {error.message}</p>}
        {listings.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
            {listings.slice(0, 10).map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        ) : (
          !error && (
            <div className="mt-5 rounded-3xl border-2 border-dashed border-green-300 bg-green-50 p-8 text-center sm:p-12">
              <h3 className="text-2xl font-bold text-green-900">Our first sellers are opening their shops</h3>
              <p className="mx-auto mt-2 max-w-xl text-green-900/80">
                We’re just getting started in Birmingham. Fresh listings will appear here soon. If you grow, farm, bake or cook, you could be one of the first.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/sell/signup" className="rounded-full bg-green-700 px-8 py-3.5 font-semibold text-white hover:bg-green-800">Open your shop</Link>
                <Link href="/help#sellers" className="rounded-full border-2 border-green-700 px-8 py-3 font-semibold text-green-700 hover:bg-green-100">How selling works</Link>
              </div>
            </div>
          )
        )}
      </section>

      {/* For new sellers */}
      <section id="sell" className="bg-green-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
            <div>
              <p className="text-sm font-semibold text-green-700">For growers, bakers and home cooks</p>
              <h2 className="mt-2 text-3xl font-extrabold text-green-900 sm:text-5xl">Turn what you make into an income.</h2>
              <p className="mt-4 max-w-xl text-lg text-green-900/80">
                Open a shop on Grown Nearby and sell to people in your neighbourhood. You stay in control of your prices, your time and how your food gets to your customers.
              </p>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {sellerBenefits.map((b) => (
                  <li key={b.title} className="rounded-2xl bg-white p-4">
                    <p className="font-bold text-green-900">{b.title}</p>
                    <p className="mt-1 text-sm text-green-900/80">{b.text}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/sell/signup" className="rounded-full bg-green-700 px-8 py-3.5 text-center font-semibold text-white hover:bg-green-800">Open your shop</Link>
                <Link href="/sell" className="rounded-full border-2 border-green-700 px-8 py-3 text-center font-semibold text-green-700 hover:bg-green-100">Learn more</Link>
              </div>
              <p className="mt-4 text-sm text-green-900/70">
                You’ll need to be registered as a food business with your local council. It’s free, and you should do it at least 28 days before you start selling.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-bold text-green-900">How it works</h3>
              <ol className="mt-4 space-y-4">
                {sellerSteps.map((s, i) => (
                  <li key={s.title} className="flex gap-4 rounded-2xl bg-white p-5">
                    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-700 text-lg font-bold text-white">{i + 1}</span>
                    <span>
                      <span className="block text-lg font-bold text-green-900">{s.title}</span>
                      <span className="mt-1 block text-green-900/80">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* For buyers */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
        <h2 className="text-center text-2xl font-extrabold text-green-900 sm:text-3xl">Shopping on Grown Nearby</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {buyerSteps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-green-100 p-6">
              <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-green-100 text-lg font-bold text-green-800">{i + 1}</span>
              <h3 className="mt-4 text-lg font-bold text-green-900">{s.title}</h3>
              <p className="mt-1 text-green-900/80">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center text-sm text-green-900/70">
          Questions? Visit our <Link href="/help" className="font-semibold text-green-700 underline">Help centre</Link> or read about <Link href="/food-safety" className="font-semibold text-green-700 underline">food safety and allergens</Link>.
        </p>
      </section>
    </main>
  );
}
