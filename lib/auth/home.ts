import type { SupabaseClient } from "@supabase/supabase-js";

// Where someone lands after signing in: sellers go to their shop manager, the Grown Nearby team to the
// admin area, and everyone else to the home page so they can start browsing.
export async function landingPath(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data: shop } = await supabase.from("shops").select("id").eq("owner_id", userId).maybeSingle();
  if (shop) return "/dashboard";
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return isAdmin ? "/admin" : "/";
}
