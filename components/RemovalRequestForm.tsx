"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { requestShopRemoval, withdrawShopRemoval, type DeleteState } from "@/app/account/delete-actions";

const field = "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";
const label = "mb-1 block font-semibold";

type Defaults = { fullName: string; address: string; email: string; phone: string };

export default function RemovalRequestForm({ defaults }: { defaults: Defaults }) {
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(requestShopRemoval, {});
  // Keeps what was typed if the request is refused (the browser clears the form otherwise)
  const [values, setValues] = useState({ ...defaults, shopName: "", role: "Owner", reason: "" });
  const bind = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [key]: e.target.value })),
  });

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="full_name" className={label}>Your full name</label>
        <input id="full_name" name="full_name" required maxLength={80} autoComplete="name" className={field} {...bind("fullName")} />
      </div>
      <div>
        <label htmlFor="role" className={label}>Your role</label>
        <select id="role" name="role" className={field} {...bind("role")}>
          <option>Owner</option>
          <option>Authorised manager</option>
        </select>
      </div>
      <div>
        <label htmlFor="shop_name" className={label}>Shop name, exactly as shown</label>
        <input id="shop_name" name="shop_name" required maxLength={60} className={field} {...bind("shopName")} />
      </div>
      <div>
        <label htmlFor="address" className={label}>Business address</label>
        <input id="address" name="address" required maxLength={250} autoComplete="street-address" className={field} {...bind("address")} />
      </div>
      <div>
        <label htmlFor="email" className={label}>Contact email</label>
        <input id="email" name="email" type="email" required maxLength={254} className={field} {...bind("email")} />
      </div>
      <div>
        <label htmlFor="phone" className={label}>Phone number</label>
        <input id="phone" name="phone" type="tel" required maxLength={20} className={field} {...bind("phone")} />
      </div>
      <div>
        <label htmlFor="reason" className={label}>Why are you leaving? (optional)</label>
        <textarea id="reason" name="reason" rows={3} maxLength={500} className={field} {...bind("reason")} />
      </div>
      <div>
        <label htmlFor="password" className={label}>Your password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={field} />
      </div>
      <label className="flex gap-3">
        <input type="checkbox" name="confirm" required className="mt-1 h-5 w-5 shrink-0 accent-green-700" />
        <span>I understand my shop pauses now, and that deletion is permanent once completed.</span>
      </label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button disabled={pending} className="rounded-full bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-60">
          {pending ? "Sending…" : "Send removal request"}
        </button>
        <Link href="/dashboard" className="rounded-full border-2 border-green-700 px-6 py-3 text-center font-semibold text-green-700 hover:bg-green-50">Keep my shop</Link>
      </div>
    </form>
  );
}

export function WithdrawRemoval({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(withdrawShopRemoval, {});
  return (
    <form action={formAction} className="mt-6">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="rounded-full border-2 border-green-700 px-6 py-3 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60">
        {pending ? "Please wait…" : "Withdraw my request"}
      </button>
      {state.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
    </form>
  );
}
