"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/server";
import { getOrigin } from "@/lib/origin";
import { business } from "@/lib/business";
import { landingPath } from "@/lib/auth/home";

export type AuthState = {
  error?: string;
  message?: string;
  // Kept so the form can refill itself after an error (the browser clears it otherwise)
  email?: string;
  name?: string;
  // "confirm" or "reset": an email was sent, so show the "check your email" screen
  sent?: "confirm" | "reset";
  role?: "buyer" | "seller";
  // What went wrong, so the screen can offer the right next step
  code?: "credentials" | "unconfirmed" | "rate";
};

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;

// Only allow sending people to pages on our own site
function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const s = String(value ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : fallback;
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  // The role only decides where we send the person next. It is not a permission:
  // what really makes someone a seller is having a shop.
  const role = formData.get("role") === "seller" ? "seller" : "buyer";

  const keep = { email, name, role } as const;
  if (name.length < 2 || name.length > 80) return { error: "Please enter your name.", ...keep };
  if (!emailOk(email)) return { error: "Please enter a valid email address.", ...keep };
  if (password.length < 8) return { error: "Your password needs at least 8 characters.", ...keep };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, role, terms_accepted_at: new Date().toISOString(), terms_version: business.version },
      emailRedirectTo: `${await getOrigin()}/auth/confirm`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "There’s already an account with that email. Sign in instead, or reset your password if you’ve forgotten it.", ...keep };
    }
    if (error.code === "weak_password") {
      return { error: "That password is too easy to guess. Please choose a longer or less common one.", ...keep };
    }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { error: "We’ve sent a few emails already. Please wait a few minutes and try again.", ...keep, code: "rate" };
    }
    return { error: "We couldn’t create your account just now. Please try again in a moment.", ...keep };
  }

  // With email confirmation on, Supabase pretends sign-up worked when the email already has an account,
  // but returns the user with no "identities". We spot that and say so, like most shops do. (This does
  // reveal that an email is registered; Supabase's rate limits stop anyone checking emails in bulk.)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { error: "There’s already an account with that email. Sign in instead, or reset your password if you’ve forgotten it.", ...keep };
  }

  // If email confirmation is switched on in Supabase, there is no session yet
  if (!data.session) return { sent: "confirm", email, name, role };
  redirect(role === "seller" ? "/sell/setup" : "/");
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!emailOk(email) || !password) return { error: "Please enter your email and password.", email };

  const supabase = await createClient();
  const { data: signedIn, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Please confirm your email first. We sent you a link when you signed up.", email, code: "unconfirmed" };
    }
    if (error.status === 429 || error.code === "over_request_rate_limit") {
      return { error: "Too many attempts. Please wait a few minutes and try again.", email, code: "rate" };
    }
    // Deliberately the same for "no such account" and "wrong password"
    return { error: "Incorrect email or password.", email, code: "credentials" };
  }

  const wanted = formData.get("next");
  redirect(wanted ? safeNext(wanted, "/") : await landingPath(supabase, signedIn.user.id));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// "Forgot your password?" Always gives the same answer, so nobody can use it to find out who has an account.
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!emailOk(email)) return { error: "Please enter a valid email address.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await getOrigin()}/auth/recover`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.status === 429) {
    return { error: "We’ve sent a few emails already. Please wait a few minutes and try again.", email };
  }
  return { sent: "reset", email };
}

// "Send the confirmation email again". Same answer whoever asks, for the same reason as above.
export async function resendConfirmation(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!emailOk(email)) return { error: "Please enter a valid email address.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await getOrigin()}/auth/confirm` },
  });
  if (error?.code === "over_email_send_rate_limit" || error?.status === 429) {
    return { error: "We’ve sent a few emails already. Please wait a few minutes and try again.", email };
  }
  return { sent: "confirm", email };
}

// Saves the new password after someone has used the link in their email
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Your password needs at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don’t match." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "This link has expired. Please ask for a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "We couldn’t save your new password. Please try again." };

  redirect(await landingPath(supabase, (data.claims.sub as string)));
}
