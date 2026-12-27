"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";

export type PauseState = { error?: string };

// Used by sellers and admins. The database checks who is allowed.
export async function setShopPaused(_prev: PauseState, formData: FormData): Promise<PauseState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const id = String(formData.get("id") ?? "");
  const { error } = await supabase.rpc("set_shop_paused", { p_shop: id, p_paused: formData.get("paused") === "true" });
  if (error) return { error: "We couldn’t change that. Please try again." };

  revalidatePath("/");
  revalidatePath(`/shop/${id}`);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin/sellers");
  return {};
}
