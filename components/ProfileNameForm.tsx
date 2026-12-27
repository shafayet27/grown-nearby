"use client";

import { useActionState } from "react";
import { updateProfileName, type NameState } from "@/app/account/actions";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

export default function ProfileNameForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState<NameState, FormData>(updateProfileName, {});

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <div>
        <label htmlFor="profile_name" className="mb-1 block text-sm font-semibold">Your name</label>
        <input id="profile_name" name="name" defaultValue={state.message ? undefined : name} key={state.message ? "saved" : "edit"} required minLength={2} maxLength={80} autoComplete="name" className={field} />
      </div>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900">{state.message}</p>}
      <button disabled={pending} className="rounded-full border-2 border-green-700 px-5 py-2 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60">
        {pending ? "Saving…" : "Save name"}
      </button>
    </form>
  );
}
