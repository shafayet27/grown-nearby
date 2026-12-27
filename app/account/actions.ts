"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";

export type NameState = { error?: string; message?: string };

// Lets someone change the name on their account
export async function updateProfileName(_prev: NameState, formData: FormData): Promise<NameState> {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "Please enter your name (2 to 80 characters)." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const { error } = await supabase.auth.updateUser({ data: { full_name: name } });
  if (error) return { error: "We couldn’t save that. Please try again." };

  revalidatePath("/account");
  return { message: "Saved." };
}
