import { createClient } from "@/lib/auth/server";

// Is the signed-in person on the Grown Nearby team? Every admin page and action checks this itself,
// because a menu or layout alone can't protect the data.
export async function getAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  if (!userId) return { supabase, userId: null, isAdmin: false };
  const { data: ok } = await supabase.rpc("is_admin");
  return { supabase, userId, isAdmin: Boolean(ok) };
}
