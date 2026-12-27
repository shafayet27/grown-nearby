import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/auth/server";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "invite", "magiclink", "email_change"];
const OWN_PATHS = ["/auth/confirm", "/auth/recover"];

// Turns a "next" value into a safe path on this site, or null. Handles full addresses on our own
// site, and ignores our own link pages so we never bounce between them.
function safePath(raw: string | null, base: URL): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw, base);
    if (u.origin !== base.origin) return null;
    if (OWN_PATHS.includes(u.pathname)) return null;
    return u.pathname + u.search;
  } catch {
    return null;
  }
}

// Handles the links in our emails. Supabase's standard emails arrive with a "code";
// custom templates arrive with a "token_hash". Both are accepted.
export async function handleAuthLink(request: NextRequest, kind: "signup" | "recovery") {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const url = request.nextUrl;
  const params = url.searchParams;
  const next = safePath(params.get("next"), url);

  // Supabase adds these when a link has expired or was already used
  if (params.get("error") || params.get("error_code")) return go("/login?error=link");

  const supabase = await createClient();
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  let recovery = kind === "recovery";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return go("/login?error=link");
  } else if (tokenHash && type && TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return go("/login?error=link");
    if (type === "recovery") recovery = true;
  } else {
    return go("/login?error=link");
  }

  // Forgot-password links go to the "choose a new password" page
  if (recovery) return go("/reset-password");
  if (next) return go(next);

  // Everyone else just confirmed their email: sellers carry on opening their shop
  const { data } = await supabase.auth.getUser();
  const role = (data.user?.user_metadata as { role?: string } | undefined)?.role;
  return go(role === "seller" ? "/sell/setup" : "/account?welcome=1");
}
