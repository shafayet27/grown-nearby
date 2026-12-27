"use client";

import { useActionState } from "react";
import { clearExpiredRecords, type ModerationState } from "@/app/admin/actions";

export default function ClearRecordsForm() {
  const [state, formAction, pending] = useActionState<ModerationState, FormData>(clearExpiredRecords, {});
  return (
    <form action={formAction} className="mt-4 space-y-3">
      <label className="flex gap-3 text-sm">
        <input type="checkbox" name="confirm" required className="mt-0.5 h-5 w-5 shrink-0 accent-green-700" />
        <span>I understand this permanently removes these details and can’t be undone.</span>
      </label>
      <button disabled={pending} className="rounded-full border-2 border-red-700 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
        {pending ? "Clearing…" : "Clear expired records"}
      </button>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-lg bg-green-100 p-3 text-sm text-green-900">{state.message}</p>}
    </form>
  );
}
