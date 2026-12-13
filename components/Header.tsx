import Link from "next/link";
import { Suspense } from "react";
import { mainCategories } from "@/lib/shop";
import { SearchIcon } from "./icons";
import { AccountLinks, AccountNav } from "./AccountNav";
import CategoryMenu from "./CategoryMenu";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 bg-white shadow-[0_1px_0_0_#e5e5e5]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <CategoryMenu />
        <Link href="/" className="text-2xl font-extrabold tracking-tight text-green-700">
          Grown Nearby
        </Link>

        <form
          action="/"
          role="search"
          className="order-last flex w-full items-center rounded-full border-2 border-green-700/30 bg-white focus-within:border-green-700 md:order-none md:w-auto md:flex-1"
        >
          <input
            name="q"
            aria-label="Search listings"
            placeholder="Search for eggs, honey, veg…"
            className="min-w-0 flex-1 bg-transparent px-5 py-2.5 outline-none"
          />
          <button
            aria-label="Search"
            className="m-1 grid h-9 w-9 place-items-center rounded-full bg-green-700 text-white hover:bg-green-800"
          >
            <SearchIcon />
          </button>
        </form>

        <Suspense fallback={<AccountLinks signedIn={false} />}>
          <AccountNav />
        </Suspense>
      </div>

      <nav aria-label="Categories" className="hidden border-t border-green-100 md:block">
        <ul className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 md:justify-center">
          {mainCategories.map((m) => (
            <li key={m.slug} className="shrink-0">
              <Link
                href={`/?main=${m.slug}`}
                className="block border-b-2 border-transparent px-3 py-2.5 text-sm font-medium hover:border-green-700"
              >
                {m.label}
              </Link>
            </li>
          ))}
          <li className="shrink-0">
            <Link
              href="/categories"
              className="block border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-green-700 hover:border-green-700"
            >
              All categories
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
