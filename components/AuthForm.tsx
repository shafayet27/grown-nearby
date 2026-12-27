"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resendConfirmation, signIn, signUp, type AuthState } from "@/app/auth/actions";
import CheckEmail from "@/components/CheckEmail";

const field =
  "w-full rounded-xl border-2 border-green-200 bg-white px-4 py-3 text-base focus:border-green-600 focus:outline-none";

type Mode = "login" | "signup" | "seller";

const copy: Record<Mode, { title: string; intro: string; button: string }> = {
  login: { title: "Sign in", intro: "Welcome back to Grown Nearby.", button: "Sign in" },
  signup: {
    title: "Create your account",
    intro: "Buy home-grown food from Birmingham sellers.",
    button: "Create account",
  },
  seller: {
    title: "Create your seller account",
    intro: "You’ll set up your shop in the next steps.",
    button: "Create account and continue",
  },
};

export default function AuthForm({ mode }: { mode: Mode }) {
  const isLogin = mode === "login";
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const linkError = params.get("error") === "link";
  const [state, formAction, pending] = useActionState<AuthState, FormData>(isLogin ? signIn : signUp, {});
  const c = copy[mode];
  const [showPassword, setShowPassword] = useState(false);
  const [dismissed, setDismissed] = useState<AuthState | null>(null);

  // After signing up, replace the form with a "check your email" screen
  if (state.sent === "confirm" && dismissed !== state) {
    const seller = state.role === "seller";
    return (
      <CheckEmail
        title="Check your email"
        email={state.email ?? ""}
        sentWhat="a link to confirm your account"
        steps={[
          "Open the email from Grown Nearby.",
          "Click the button to confirm your email address.",
          seller ? "We’ll take you straight to setting up your shop." : "You’ll be signed in and ready to order.",
        ]}
        resendLabel="Send the email again"
        resendAction={resendConfirmation}
        onStartAgain={() => setDismissed(state)}
        startAgainLabel="Wrong email? Start again"
      >
        <p className="mt-2 text-sm text-green-900/80">
          Already have an account with this email? <Link href="/login" className="font-semibold text-green-700 underline">Sign in</Link> or{" "}
          <Link href="/forgot-password" className="font-semibold text-green-700 underline">reset your password</Link>.
        </p>
      </CheckEmail>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      {mode === "seller" && (
        <div className="mb-6">
          <p className="text-sm font-semibold text-green-700">Step 1 of 5</p>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i === 0 ? "bg-green-700" : "bg-green-100"}`} />
            ))}
          </div>
        </div>
      )}

      <h1 className="text-3xl font-extrabold text-green-900">{c.title}</h1>
      <p className="mt-2 text-green-900/80">{c.intro}</p>

      <form action={formAction} className="mt-6 space-y-4">
        {!isLogin && (
          <div>
            <label htmlFor="name" className="mb-1 block font-semibold">
              {mode === "seller" ? "Your full name" : "Your name"}
            </label>
            <input id="name" name="name" autoComplete="name" required maxLength={80} defaultValue={state.name ?? ""} className={field} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email ?? ""} aria-invalid={state.code === "credentials" || undefined} className={field} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block font-semibold">Password</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={isLogin ? undefined : 8}
              required
              aria-invalid={state.code === "credentials" || undefined}
              className={`${field} pr-20`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-green-700 hover:text-green-800"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {!isLogin && <p className="mt-1 text-sm text-green-900/70">At least 8 characters.</p>}
          {isLogin && (
            <p className="mt-1 text-sm">
              <Link href="/forgot-password" className="font-semibold text-green-700 underline">Forgot your password?</Link>
            </p>
          )}
        </div>

        <input type="hidden" name="role" value={mode === "seller" ? "seller" : "buyer"} />
        {isLogin && next && <input type="hidden" name="next" value={next} />}

        {isLogin && linkError && !state.error && (
          <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            That link has expired or has already been used. Sign in below, or use “Forgot your password?” to get a new one.
          </p>
        )}
        {state.error && state.code === "credentials" && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="font-semibold">{state.error}</p>
            <p className="mt-1">
              Check your details and try again, <Link href="/forgot-password" className="font-semibold underline">reset your password</Link>, or{" "}
              <Link href="/signup" className="font-semibold underline">create an account</Link>.
            </p>
          </div>
        )}
        {state.error && state.code === "unconfirmed" && (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <span className="font-semibold">Please confirm your email first.</span> We sent a link to <strong className="break-all">{state.email}</strong> when you signed up.
          </p>
        )}
        {state.error && state.code !== "credentials" && state.code !== "unconfirmed" && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p>{state.error}</p>
            {!isLogin && state.error.startsWith("There’s already an account") && (
              <p className="mt-2">
                <Link href="/login" className="font-semibold underline">Sign in</Link> or{" "}
                <Link href="/forgot-password" className="font-semibold underline">reset your password</Link>.
              </p>
            )}
          </div>
        )}

        {!isLogin && (
          <p className="text-sm text-green-900/80">
            By creating an account you agree to our <Link href="/terms" className="font-semibold text-green-700 underline">Terms of use</Link>
            {mode === "seller" && <>, our <Link href="/seller-terms" className="font-semibold text-green-700 underline">Seller terms</Link></>}
            {" "}and <Link href="/privacy" className="font-semibold text-green-700 underline">Privacy policy</Link>.
          </p>
        )}

        <button
          disabled={pending}
          className="w-full rounded-full bg-green-700 px-5 py-3.5 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
        >
          {pending ? "Please wait…" : c.button}
        </button>
      </form>

      {isLogin && state.code === "unconfirmed" && state.email && <ResendBox email={state.email} />}

      <div className="mt-6 space-y-2 text-center text-sm">
        {mode === "login" && (
          <>
            <p>New here? <Link href="/signup" className="font-semibold text-green-700 underline">Create an account</Link></p>
            <p>Want to sell? <Link href="/sell" className="font-semibold text-green-700 underline">Open a shop</Link></p>
          </>
        )}
        {mode === "signup" && (
          <>
            <p>Already have an account? <Link href="/login" className="font-semibold text-green-700 underline">Sign in</Link></p>
            <p>Want to sell your food? <Link href="/sell" className="font-semibold text-green-700 underline">Open a shop</Link></p>
          </>
        )}
        {mode === "seller" && (
          <p>
            Already have an account?{" "}
            <Link href="/login?next=/sell/setup" className="font-semibold text-green-700 underline">Sign in</Link>
          </p>
        )}
      </div>
    </main>
  );
}

// "Resend confirmation email" for someone who tried to sign in before confirming
function ResendBox({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(resendConfirmation, {});
  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="email" value={email} />
      <button
        disabled={pending}
        className="w-full rounded-full border-2 border-green-700 px-5 py-3 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send the confirmation email again"}
      </button>
      {state.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.sent && !state.error && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-900">Sent. Please check your inbox and spam folder.</p>}
    </form>
  );
}
