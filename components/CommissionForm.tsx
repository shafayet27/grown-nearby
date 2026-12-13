"use client";

import { useActionState } from "react";
import { updateCommission, type CommissionState } from "@/app/admin/actions";

export default function CommissionForm({ current }: { current: number }) {
  const [state, formAction, pending] = useActionState<CommissionState, FormData>(updateCommission, {});

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div className="max-w-xs">
        <label htmlFor="percent" className="mb-1 block font-semibold">Commission (%) on the item price</label>
        <input
          id="percent"
          name="percent"
          type="number"
          min="0"
          max="30"
          step="0.01"
          inputMode="decimal"
          defaultValue={current}
          required
          className="w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none"
        />
      </div>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}
      <button disabled={pending} className="w-full rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto">
        {pending ? "Saving…" : "Save commission"}
      </button>
    </form>
  );
}
