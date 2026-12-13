"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categoryGroups, mainCategories, meatTypes } from "@/lib/shop";
import { MenuIcon } from "./icons";

// The three-bar menu on phones: tap it and every category appears in a list under the header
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
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const row = "block rounded-lg px-3 py-3 text-base font-medium hover:bg-green-50";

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
        <div
          id="category-menu"
          className="absolute inset-x-0 top-full z-30 max-h-[75vh] overflow-y-auto border-t border-green-100 bg-white shadow-xl"
        >
          <nav aria-label="All categories" className="px-4 py-3">
            <p className="px-3 pb-1 text-xs font-bold text-green-900/60">Shop by who made it</p>
            <ul>
              {mainCategories.map((m) => (
                <li key={m.slug}>
                  <Link href={`/?main=${m.slug}`} onClick={close} className={`${row} font-semibold`}>
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>

            {categoryGroups.map((g) => (
              <div key={g.title} className="mt-3 border-t border-green-100 pt-3">
                <p className="px-3 pb-1 text-xs font-bold text-green-900/60">{g.title}</p>
                <ul>
                  {g.items.map((c) => (
                    <li key={c}>
                      <Link href={`/?cat=${encodeURIComponent(c)}`} onClick={close} className={row}>
                        {c}
                      </Link>
                      {c === "Meat" && (
                        <p className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-2 text-sm">
                          {meatTypes.map((m) => (
                            <Link key={m} href={`/?cat=Meat&sub=${m}`} onClick={close} className="py-1 text-green-700 underline">
                              {m}
                            </Link>
                          ))}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <Link href="/categories" onClick={close} className="mt-3 block border-t border-green-100 px-3 py-3 text-base font-semibold text-green-700">
              See all categories
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
