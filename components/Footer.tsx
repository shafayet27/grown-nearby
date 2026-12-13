import Link from "next/link";
import { mainCategories } from "@/lib/shop";
import { ChevronIcon } from "./icons";

const columns = [
  {
    title: "Shop",
    links: [
      ...mainCategories.map((m) => ({ label: m.label, href: `/?main=${m.slug}` })),
      { label: "All categories", href: "/categories" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Sell on Grown Nearby", href: "/sell" },
      { label: "Seller guide", href: "/help#sellers" },
      { label: "Delivery and collection", href: "/help#delivery" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "Our story", href: "/about" },
      { label: "Food safety", href: "/food-safety" },
      { label: "Where we deliver", href: "/help#delivery" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "Contact us", href: "/contact" },
      { label: "Orders and returns", href: "/refunds" },
    ],
  },
];

// A short footer: four headings that open to show their links
export default function Footer() {
  return (
    <footer className="mt-12 border-t border-green-100 bg-green-50 text-green-900">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid md:grid-cols-4 md:gap-x-8">
          {columns.map((c) => (
            <details key={c.title} className="group border-b border-green-200 md:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-bold marker:hidden [&::-webkit-details-marker]:hidden">
                {c.title}
                <span className="transition-transform group-open:rotate-180">
                  <ChevronIcon />
                </span>
              </summary>
              <ul className="space-y-2.5 pb-4 text-sm">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="hover:underline">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-green-200 py-4 text-sm md:mt-2">
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="rounded-full bg-white px-3 py-1">Birmingham, United Kingdom</span>
            <span>© 2026 Grown Nearby</span>
          </span>
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/cookies" className="hover:underline">Cookies</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
