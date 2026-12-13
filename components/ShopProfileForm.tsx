"use client";

import { useActionState } from "react";
import { updateShopProfile, type ProfileState } from "@/app/dashboard/settings/actions";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

export default function ShopProfileForm({ name, description }: { name: string; description: string }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(updateShopProfile, {});

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div>
        <label htmlFor="shop_name" className="mb-1 block font-semibold">Shop name</label>
        <input id="shop_name" name="name" defaultValue={name} required minLength={3} maxLength={60} className={field} />
      </div>
      <div>
        <label htmlFor="shop_description" className="mb-1 block font-semibold">About your shop</label>
        <textarea id="shop_description" name="description" defaultValue={description} rows={4} maxLength={500} className={field} placeholder="What do you grow or make?" />
      </div>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}
      <button disabled={pending} className="w-full rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
