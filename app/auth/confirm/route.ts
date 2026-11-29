import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/auth/server";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "invite", "magiclink", "email_change"];

// People land here from the link in our emails (confirm your email, reset your password)
export async function GET(request: NextRequest) {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));

  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  if (!tokenHash || !type || !TYPES.includes(type)) return go("/login?error=link");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return go("/login?error=link");

  // Forgot-password links go to the "choose a new password" page
  if (type === "recovery") return go("/reset-password");

  // Everyone else just confirmed their email: sellers carry on opening their shop
  const { data } = await supabase.auth.getUser();
  const role = (data.user?.user_metadata as { role?: string } | undefined)?.role;
  return go(role === "seller" ? "/sell/setup" : "/");
}
