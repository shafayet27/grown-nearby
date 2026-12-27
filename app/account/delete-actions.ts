"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/auth/server";
import { closeAccount } from "@/lib/account";
import { notifyAdminRemovalRequest } from "@/lib/email/notify";

export type DeleteState = { error?: string; message?: string };

type Db = Awaited<ReturnType<typeof createClient>>;

// Checks the password on a separate connection, so a wrong one doesn't disturb this session
async function passwordError(email: string, password: string) {
  if (!password) return "Please enter your password.";
  const check = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await check.auth.signInWithPassword({ email, password });
  if (!error) return null;
  return error.status === 429 ? "Too many attempts. Please wait a few minutes." : "That password isn’t right.";
}

async function openShop(supabase: Db, userId: string) {
  const { data } = await supabase.from("shops").select("id,closed_at").eq("owner_id", userId).maybeSingle();
  return data && !data.closed_at ? data : null;
}

function refreshShop() {
  revalidatePath("/account/delete");
  revalidatePath("/dashboard");
  revalidatePath("/");
}

// Buyers delete their own account straight away
export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  if (!formData.get("confirm")) return { error: "Please tick the box to show you understand." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) return { error: "Please sign in first." };

  // Sellers go through the removal request instead
  if (await openShop(supabase, user.id)) return { error: "You have a shop, so please send a removal request instead." };

  const wrong = await passwordError(user.email, String(formData.get("password") ?? ""));
  if (wrong) return { error: wrong };

  const result = await closeAccount(user.id);
  if (result.error) return { error: result.error };

  await supabase.auth.signOut({ scope: "local" });
  redirect("/goodbye");
}

// Sellers ask to be removed. The shop pauses at once and the team completes the deletion.
export async function requestShopRemoval(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  if (!formData.get("confirm")) return { error: "Please tick the box to show you understand." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) return { error: "Please sign in first." };

  const wrong = await passwordError(user.email, String(formData.get("password") ?? ""));
  if (wrong) return { error: wrong };

  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const { error } = await supabase.rpc("request_shop_removal", {
    p_full_name: text("full_name"),
    p_role: text("role"),
    p_shop_name: text("shop_name"),
    p_address: text("address"),
    p_email: text("email"),
    p_phone: text("phone"),
    p_reason: text("reason"),
  });
  if (error) return { error: error.code === "P0001" ? error.message : "We couldn’t send your request. Please try again." };

  const shop = await openShop(supabase, user.id);
  if (shop) await notifyAdminRemovalRequest(shop.id);
  refreshShop();
  return { message: "Request sent." };
}

export async function withdrawShopRemoval(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const { error } = await supabase.rpc("end_shop_removal", { p_id: String(formData.get("id") ?? ""), p_status: "withdrawn", p_note: "" });
  if (error) return { error: "We couldn’t withdraw that request. Please contact us." };
  refreshShop();
  return { message: "Request withdrawn." };
}
