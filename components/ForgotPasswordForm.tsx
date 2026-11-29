"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-extrabold text-green-900">Forgot your password?</h1>
      <p className="mt-2 text-green-900/80">Enter your email and we’ll send you a link to choose a new one.</p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className={field} />
        </div>

        {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
        {state.message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900">{state.message}</p>}

        <button
          disabled={pending}
          className="w-full rounded-full bg-green-700 px-5 py-3.5 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send me a link"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-green-700 underline">Back to sign in</Link>
      </p>
    </main>
  );
}
