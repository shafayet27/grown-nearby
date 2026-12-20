"use client";

import { useActionState } from "react";
import { completeWithCode, type HandoverState } from "@/app/orders/actions";

// Where a seller types in the buyer's 4-digit code to finish a collection or delivery order
export default function HandoverForm({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<HandoverState, FormData>(completeWithCode, {});

  return (
    <form action={formAction} className="w-full space-y-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`code-${id}`} className="block text-sm font-semibold">Buyer’s 4-digit code</label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          id={`code-${id}`}
          name="code"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          required
          autoComplete="off"
          placeholder="0000"
          className="w-full rounded-xl border-2 border-green-200 px-4 py-2.5 text-center text-lg tracking-[0.4em] focus:border-green-600 focus:outline-none sm:w-36"
        />
        <button disabled={pending} className="w-full rounded-full bg-green-700 px-6 py-2.5 font-semibold text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto">
          {pending ? "Checking…" : "Confirm handover and get paid"}
        </button>
      </div>
      <p className="text-xs text-green-900/70">Ask the buyer for the code when you hand over their order. They can see it on their order page.</p>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}
    </form>
  );
}
