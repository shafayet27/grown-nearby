"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/server";
import { getOrigin } from "@/lib/origin";
import { business } from "@/lib/business";

export type AuthState = { error?: string; message?: string };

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

  if (name.length < 2 || name.length > 80) return { error: "Please enter your name." };
  if (!emailOk(email)) return { error: "Please enter a valid email address." };
  if (password.length < 8) return { error: "Your password needs at least 8 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, role, terms_accepted_at: new Date().toISOString(), terms_version: business.version },
      emailRedirectTo: `${await getOrigin()}/auth/confirm`,
    },
  });
  if (error) return { error: error.message };

  // If email confirmation is switched on in Supabase, there is no session yet
  if (!data.session) {
    return {
      message:
        role === "seller"
          ? "Account created. Check your email to confirm it, then sign in to open your shop."
          : "Account created. Check your email to confirm it, then sign in.",
    };
  }
  redirect(role === "seller" ? "/sell/setup" : "/");
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!emailOk(email) || !password) return { error: "Please enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Please confirm your email first. We sent you a link when you signed up." };
    }
    return { error: "That email and password don’t match. Please try again." };
  }

  redirect(safeNext(formData.get("next"), "/dashboard"));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// "Forgot your password?" Always gives the same answer, so nobody can use it to find out who has an account.
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!emailOk(email)) return { error: "Please enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await getOrigin()}/auth/recover`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.status === 429) {
    return { error: "We’ve sent a few emails already. Please wait a few minutes and try again." };
  }
  return { message: "If there’s an account for that email, we’ve sent a link to reset your password. It can take a minute to arrive." };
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

  redirect("/dashboard");
}
