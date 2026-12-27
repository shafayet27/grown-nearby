"use client";

import { useEffect, useRef, useState } from "react";
import { UserIcon } from "./icons";

// The account button in the headers on phones. The links and the
// sign-out button are passed in as children, so this file only handles opening and closing.
export default function MobileAccountMenu({
  children,
  className = "relative ml-auto sm:hidden",
  buttonClassName = "grid h-11 w-11 place-items-center rounded-full border border-green-200 text-green-900 hover:bg-green-50",
}: {
  children: React.ReactNode;
  className?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={box} className={className}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={open ? "Close account menu" : "Open account menu"}
        className={buttonClassName}
      >
        <UserIcon />
      </button>

      {/* Stays in the page while closed (just hidden), so signing out is never interrupted */}
      <div
        id="account-menu"
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-green-100 bg-white p-2 text-base shadow-xl"
      >
        {children}
      </div>
    </div>
  );
}
