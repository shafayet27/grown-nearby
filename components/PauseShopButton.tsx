"use client";

import { useActionState } from "react";
import { setShopPaused, type PauseState } from "@/app/shop-pause-actions";

export default function PauseShopButton({ shopId, paused }: { shopId: string; paused: boolean }) {
  const [state, formAction, pending] = useActionState<PauseState, FormData>(setShopPaused, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={shopId} />
      <input type="hidden" name="paused" value={paused ? "false" : "true"} />
      <button
        disabled={pending}
        className={
          paused
            ? "whitespace-nowrap rounded-full bg-green-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
            : "whitespace-nowrap rounded-full border-2 border-green-700 px-4 py-1.5 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60"
        }
      >
        {pending ? "Saving…" : paused ? "Go online" : "Pause shop"}
      </button>
      {state.error && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">{state.error}</p>}
    </form>
  );
}
