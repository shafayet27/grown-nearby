"use client";

import { useActionState } from "react";
import { updateContactPhone, type ContactState } from "@/app/dashboard/settings/actions";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

export default function ContactForm({ phone }: { phone: string }) {
  const [state, formAction, pending] = useActionState<ContactState, FormData>(updateContactPhone, {});

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div className="sm:max-w-xs">
        <label htmlFor="shop_phone" className="mb-1 block font-semibold">Contact number</label>
        <input
          id="shop_phone"
          name="phone"
          type="tel"
          defaultValue={phone}
          required
          maxLength={20}
          autoComplete="tel"
          className={field}
          placeholder="07123 456789"
        />
      </div>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}
      <button disabled={pending} className="w-full rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto">
        {pending ? "Saving…" : "Save number"}
      </button>
    </form>
  );
}
