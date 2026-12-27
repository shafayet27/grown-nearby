"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categoryGroups, mainCategories, meatTypes } from "@/lib/shop";
import { ChevronIcon, MenuIcon } from "./icons";

// The three-bar menu on phones. Everything starts folded away, so the list is short;
// tap a heading to open it, and tap Meat to see the types of meat.
export default function CategoryMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    // Stop the page behind the menu from scrolling while the menu is open
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "block rounded-lg px-3 py-3 text-base hover:bg-green-50";
  const summary =
    "flex cursor-pointer list-none items-center justify-between py-4 text-base font-semibold marker:hidden [&::-webkit-details-marker]:hidden";

  return (
    <div ref={box} className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="category-menu"
        aria-label={open ? "Close categories" : "Open categories"}
        className="-ml-2 grid h-11 w-11 place-items-center rounded-full text-green-900 hover:bg-green-50"
      >
        <MenuIcon />
      </button>

      {open && (
        <>
        <div aria-hidden="true" className="absolute inset-x-0 top-full z-20 h-[100dvh] bg-black/30" />
        <div
          id="category-menu"
          className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-8rem)] touch-pan-y overflow-y-auto overscroll-contain border-t border-green-100 bg-white shadow-xl"
        >
          <nav aria-label="All categories" className="px-4 py-1">
            {/* Our main categories sit at the top as plain links, with no dropdown */}
            <ul className="border-b border-green-100 py-2">
              {mainCategories.map((m) => (
                <li key={m.slug}>
                  <Link href={`/?main=${m.slug}`} onClick={close} className={`${item} font-semibold`}>
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>

            {categoryGroups.map((g) => (
              <details key={g.title} className="group border-b border-green-100">
                <summary className={summary}>
                  {g.title}
                  <span className="transition-transform group-open:rotate-180"><ChevronIcon /></span>
                </summary>
                <ul className="pb-2">
                  {g.items.map((c) =>
                    c === "Meat" ? (
                      <li key={c}>
                        <details className="group/meat">
                          <summary className={`${item} flex cursor-pointer list-none items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden`}>
                            Meat
                            <span className="transition-transform group-open/meat:rotate-180"><ChevronIcon /></span>
                          </summary>
                          <ul className="mb-1 ml-3 border-l border-green-200 pl-2">
                            <li>
                              <Link href="/?cat=Meat" onClick={close} className={item}>All meat</Link>
                            </li>
                            {meatTypes.map((m) => (
                              <li key={m}>
                                <Link href={`/?cat=Meat&sub=${m}`} onClick={close} className={item}>{m}</Link>
                              </li>
                            ))}
                          </ul>
                        </details>
                      </li>
                    ) : (
                      <li key={c}>
                        <Link href={`/?cat=${encodeURIComponent(c)}`} onClick={close} className={item}>{c}</Link>
                      </li>
                    )
                  )}
                </ul>
              </details>
            ))}

            <Link href="/categories" onClick={close} className="block px-3 py-4 text-base font-semibold text-green-700">
              See all categories
            </Link>
          </nav>
        </div>
        </>
      )}
    </div>
  );
}
