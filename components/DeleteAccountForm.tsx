"use client";

import { useActionState } from "react";
import Link from "next/link";
import { deleteAccount, type DeleteState } from "@/app/account/delete-actions";

export default function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="password" className="mb-1 block font-semibold">Your password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none" />
      </div>
      <label className="flex gap-3">
        <input type="checkbox" name="confirm" required className="mt-1 h-5 w-5 shrink-0 accent-green-700" />
        <span>I understand this is permanent and can’t be undone.</span>
      </label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button disabled={pending} className="rounded-full bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-60">
          {pending ? "Deleting…" : "Delete my account"}
        </button>
        <Link href="/account" className="rounded-full border-2 border-green-700 px-6 py-3 text-center font-semibold text-green-700 hover:bg-green-50">Keep my account</Link>
      </div>
    </form>
  );
}
