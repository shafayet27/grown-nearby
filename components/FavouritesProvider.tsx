"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/auth/client";

type Result = "ok" | "login" | "error";

type Favourites = {
  ids: ReadonlySet<string>;
  signedIn: boolean;
  toggle: (listingId: string) => Promise<Result>;
};

const Ctx = createContext<Favourites>({ ids: new Set(), signedIn: false, toggle: async () => "login" });

export const useFavourites = () => useContext(Ctx);

// Keeps the list of the visitor's favourites, so every heart on the page knows whether it is filled in.
// It reads the list in the browser, so the shop pages themselves stay fast for everyone.
export default function FavouritesProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (!data.session) {
        setSignedIn(false);
        setIds(new Set());
        return;
      }
      const { data: rows } = await supabase.from("favourites").select("listing_id");
      if (!alive) return;
      setSignedIn(true);
      setIds(new Set((rows ?? []).map((r) => r.listing_id as string)));
    };
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const toggle = useCallback(
    async (listingId: string): Promise<Result> => {
      if (!signedIn) return "login";
      const had = ids.has(listingId);

      // Show the change straight away, and undo it if saving fails
      const flip = (add: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (add) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
      flip(!had);

      const { error } = had
        ? await supabase.from("favourites").delete().eq("listing_id", listingId)
        : await supabase.from("favourites").insert({ listing_id: listingId });

      if (error && error.code !== "23505") {
        flip(had);
        return "error";
      }
      return "ok";
    },
    [ids, signedIn, supabase]
  );

  const value = useMemo(() => ({ ids, signedIn, toggle }), [ids, signedIn, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
