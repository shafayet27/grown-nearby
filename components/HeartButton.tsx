"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFavourites } from "@/components/FavouritesProvider";
import { HeartIcon } from "@/components/icons";

// The heart on a listing. "card" sits over a photo; "full" is a labelled button for the listing page.
export default function HeartButton({ listingId, variant = "card" }: { listingId: string; variant?: "card" | "full" }) {
  const { ids, toggle } = useFavourites();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const saved = ids.has(listingId);

  async function onClick() {
    setFailed(false);
    const result = await toggle(listingId);
    if (result === "login") {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    } else if (result === "error") {
      setFailed(true);
    }
  }

  if (variant === "full") {
    return (
      <div>
        <button
          type="button"
          onClick={onClick}
          aria-pressed={saved}
          className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-green-700 px-6 py-3 font-semibold text-green-700 hover:bg-green-50"
        >
          <HeartIcon filled={saved} />
          {saved ? "Saved to favourites" : "Save to favourites"}
        </button>
        {failed && <p role="alert" className="mt-2 text-sm text-red-800">We couldn’t save that. Please try again.</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "Remove from favourites" : "Save to favourites"}
      className={`absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow hover:scale-105 ${saved ? "text-green-700" : "text-green-900"}`}
    >
      <HeartIcon filled={saved} />
    </button>
  );
}
