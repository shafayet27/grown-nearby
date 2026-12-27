"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";
import CheckEmail from "@/components/CheckEmail";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  const [dismissed, setDismissed] = useState<AuthState | null>(null);

  if (state.sent && dismissed !== state) {
    return (
      <CheckEmail
        title="Check your email"
        email={state.email ?? ""}
        sentWhat="a link to reset your password"
        steps={["Open the email from Grown Nearby.", "Click the link and choose a new password.", "Sign in with your new password."]}
        resendLabel="Send the link again"
        resendAction={requestPasswordReset}
        onStartAgain={() => setDismissed(state)}
        startAgainLabel="Use a different email"
      >
        <p className="mt-2 text-sm text-green-900/80">If there isn’t an account for that email, nothing will arrive. Check the spelling, or <Link href="/signup" className="font-semibold text-green-700 underline">create an account</Link>.</p>
      </CheckEmail>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-extrabold text-green-900">Forgot your password?</h1>
      <p className="mt-2 text-green-900/80">Enter your email and we’ll send you a link to choose a new one.</p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email ?? ""} className={field} />
        </div>

        {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}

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
