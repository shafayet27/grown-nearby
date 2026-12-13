"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";

export type ProfileState = { error?: string; message?: string };

// Lets a seller change their shop's name and description
export async function updateShopProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in first." };

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (name.length < 3 || name.length > 60) return { error: "Your shop name needs to be 3 to 60 characters." };
  if (description.length > 500) return { error: "Please keep the description under 500 characters." };

  const { data: rows, error } = await supabase
    .from("shops")
    .update({ name, description: description || null })
    .eq("owner_id", userId)
    .select("id");
  if (error || !rows || rows.length === 0) return { error: "We couldn’t save that. Please try again." };

  revalidatePath("/dashboard");
  revalidatePath(`/shop/${rows[0].id}`);
  return { message: "Saved." };
}
