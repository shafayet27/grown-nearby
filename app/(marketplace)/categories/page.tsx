import type { Metadata } from "next";
import Link from "next/link";
import { categoryEmoji, categoryGroups, mainCategories, meatTypes } from "@/lib/shop";

export const metadata: Metadata = { title: "All categories – Grown Nearby" };

export default function CategoriesPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold text-green-900 sm:text-4xl">All categories</h1>

      <section className="mt-6">
        <h2 className="text-xl font-bold">Shop by who made it</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {mainCategories.map((m) => (
            <li key={m.slug}>
              <Link href={`/?main=${m.slug}`} className="inline-block rounded-full border border-green-200 px-5 py-2 font-medium hover:bg-green-50">
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {categoryGroups.map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="text-xl font-bold">{g.title}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.items.map((c) => (
              <li key={c}>
                <Link
                  href={`/?cat=${encodeURIComponent(c)}`}
                  className="flex items-center gap-3 rounded-2xl border border-green-100 p-3 hover:bg-green-50"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-50 text-2xl">{categoryEmoji[c]}</span>
                  <span className="font-medium leading-tight">{c}</span>
                </Link>
                {c === "Meat" && (
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 px-1 text-sm">
                    {meatTypes.map((m) => (
                      <Link key={m} href={`/?cat=Meat&sub=${m}`} className="text-green-700 underline">{m}</Link>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
