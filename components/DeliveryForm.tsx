"use client";

import { useActionState, useState } from "react";
import { saveDeliveryOptions, type DeliveryState } from "@/app/dashboard/delivery/actions";
import type { DeliveryOption } from "@/lib/shop";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";
const label = "mb-1 block font-semibold";
const box = "rounded-2xl border border-green-100 p-4";

export default function DeliveryForm({ options }: { options: DeliveryOption[] }) {
  const [state, formAction, pending] = useActionState<DeliveryState, FormData>(saveDeliveryOptions, {});
  const find = (m: string) => options.find((o) => o.method === m);
  const collection = find("collection");
  const delivery = find("seller_delivery");
  const courier = find("courier");

  const [hasCollection, setHasCollection] = useState(Boolean(collection));
  const [hasDelivery, setHasDelivery] = useState(Boolean(delivery));
  const [hasCourier, setHasCourier] = useState(Boolean(courier));
  const pounds = (o?: DeliveryOption) => ((o?.fee_pence ?? 0) / 100).toFixed(2);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div className={box}>
        <label className="flex items-center gap-3 font-semibold">
          <input type="checkbox" name="collection" checked={hasCollection} onChange={(e) => setHasCollection(e.target.checked)} className="h-5 w-5 accent-green-700" />
          Collection from me
        </label>
        {hasCollection && (
          <div className="mt-3">
            <label htmlFor="d_collection_notes" className={label}>Days and times (optional)</label>
            <input id="d_collection_notes" name="collection_notes" defaultValue={collection?.notes ?? ""} maxLength={200} className={field} placeholder="e.g. Saturdays 10am to 2pm" />
          </div>
        )}
      </div>

      <div className={box}>
        <label className="flex items-center gap-3 font-semibold">
          <input type="checkbox" name="delivery" checked={hasDelivery} onChange={(e) => setHasDelivery(e.target.checked)} className="h-5 w-5 accent-green-700" />
          I deliver it myself
        </label>
        {hasDelivery && (
          <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
            <div>
              <label htmlFor="d_delivery_fee" className={label}>Delivery charge (£) per order</label>
              <input id="d_delivery_fee" name="delivery_fee" type="number" min="0" max="50" step="0.01" inputMode="decimal" defaultValue={pounds(delivery)} className={field} />
            </div>
            <div>
              <label htmlFor="d_delivery_notes" className={label}>Area and days (optional)</label>
              <input id="d_delivery_notes" name="delivery_notes" defaultValue={delivery?.notes ?? ""} maxLength={200} className={field} placeholder="e.g. Within 5 miles, weekends" />
            </div>
          </div>
        )}
        {hasDelivery && <p className="mt-2 text-sm text-green-900/70">Enter 0 for free delivery. The delivery charge is all yours, with no commission taken.</p>}
      </div>

      <div className={box}>
        <label className="flex items-center gap-3 font-semibold">
          <input type="checkbox" name="courier" checked={hasCourier} onChange={(e) => setHasCourier(e.target.checked)} className="h-5 w-5 accent-green-700" />
          I post items that keep by courier (Evri or DPD)
        </label>
        <p className="mt-1 text-sm text-green-900/70">
          Only used for items that keep without refrigeration, like honey or jam. Home-cooked food, meat, poultry, eggs and dairy are never posted.
        </p>
        {hasCourier && (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="d_courier_provider" className={label}>Courier</label>
              <select id="d_courier_provider" name="courier_provider" defaultValue={courier?.courier ?? "evri"} className={field}>
                <option value="evri">Evri</option>
                <option value="dpd">DPD</option>
              </select>
            </div>
            <div>
              <label htmlFor="d_courier_fee" className={label}>Postage (£)</label>
              <input id="d_courier_fee" name="courier_fee" type="number" min="0" max="50" step="0.01" inputMode="decimal" defaultValue={courier ? pounds(courier) : "3.95"} className={field} />
            </div>
            <div>
              <label htmlFor="d_courier_notes" className={label}>Note (optional)</label>
              <input id="d_courier_notes" name="courier_notes" defaultValue={courier?.notes ?? ""} maxLength={200} className={field} placeholder="e.g. Posted in 2 days" />
            </div>
          </div>
        )}
      </div>

      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}

      <button
        disabled={pending}
        className="w-full rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Saving…" : "Save delivery options"}
      </button>
    </form>
  );
}
