"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { AuthState } from "@/app/auth/actions";

type Props = {
  title: string;
  email: string;
  // What we sent, for example "a link to confirm your account"
  sentWhat: string;
  steps: string[];
  resendLabel: string;
  resendAction: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  onStartAgain: () => void;
  startAgainLabel: string;
  children?: React.ReactNode;
};

// Shown after sign-up or "forgot password", instead of leaving the form on screen
export default function CheckEmail({ title, email, sentWhat, steps, resendLabel, resendAction, onStartAgain, startAgainLabel, children }: Props) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(resendAction, {});

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-extrabold text-green-900">{title}</h1>
      <p className="mt-3 text-green-900/90">
        We’ve sent {sentWhat} to <strong className="break-all">{email}</strong>. It can take a minute to arrive.
      </p>

      <ol className="mt-6 space-y-3 rounded-2xl bg-green-50 p-5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-700 text-sm font-bold text-white">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <p className="mt-5 text-sm text-green-900/80">Can’t see it? Check your spam or junk folder.</p>
      {children}

      <form action={formAction} className="mt-6">
        <input type="hidden" name="email" value={email} />
        <button
          disabled={pending}
          className="w-full rounded-full border-2 border-green-700 px-5 py-3 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60"
        >
          {pending ? "Sending…" : resendLabel}
        </button>
        {state.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
        {(state.message || state.sent) && !state.error && (
          <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-900">Sent again. Please check your inbox.</p>
        )}
      </form>

      <div className="mt-6 space-y-2 text-center text-sm">
        <p>
          <button type="button" onClick={onStartAgain} className="font-semibold text-green-700 underline">{startAgainLabel}</button>
        </p>
        <p>
          <Link href="/login" className="font-semibold text-green-700 underline">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
