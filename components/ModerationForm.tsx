"use client";

import { useActionState } from "react";
import type { ModerationState } from "@/app/admin/actions";

type Props = {
  action: (prev: ModerationState, formData: FormData) => Promise<ModerationState>;
  id: string;
  label: string;
  // When set, the admin must give a reason (the seller is told it)
  reasonLabel?: string;
  danger?: boolean;
};

// A small button for admin actions. With a reason label it opens a box to type the reason first.
export default function ModerationForm({ action, id, label, reasonLabel, danger }: Props) {
  const [state, formAction, pending] = useActionState<ModerationState, FormData>(action, {});

  const button = danger
    ? "rounded-full border-2 border-red-700 px-4 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
    : "rounded-full border-2 border-green-700 px-4 py-1.5 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60";

  const feedback = (
    <>
      {state.error && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="mt-2 rounded-lg bg-green-100 p-2 text-xs text-green-900">{state.message}</p>}
    </>
  );

  if (!reasonLabel) {
    return (
      <form action={formAction}>
        <input type="hidden" name="id" value={id} />
        <button disabled={pending} className={button}>{pending ? "Saving…" : label}</button>
        {feedback}
      </form>
    );
  }

  return (
    <details className="group">
      <summary className={`inline-block cursor-pointer list-none ${button}`}>{label}</summary>
      <form action={formAction} className="mt-2 w-64 space-y-2 rounded-xl border border-green-100 bg-white p-3 text-left">
        <input type="hidden" name="id" value={id} />
        <label className="block text-xs font-semibold">
          {reasonLabel}
          <textarea
            name="reason"
            required
            minLength={3}
            maxLength={300}
            rows={3}
            className="mt-1 w-full rounded-lg border-2 border-green-200 px-2 py-1.5 text-sm font-normal focus:border-green-600 focus:outline-none"
          />
        </label>
        <button disabled={pending} className={button}>{pending ? "Saving…" : `Confirm: ${label.toLowerCase()}`}</button>
        {feedback}
      </form>
    </details>
  );
}
