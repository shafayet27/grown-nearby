"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";
import { parseDeliveryOptions } from "@/lib/delivery";

export type DeliveryState = { error?: string; message?: string };

// Lets a seller change how buyers get their food, and what they charge for it
export async function saveDeliveryOptions(_prev: DeliveryState, formData: FormData): Promise<DeliveryState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const parsed = parseDeliveryOptions(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { error } = await supabase.rpc("set_delivery_options", { p_options: parsed.options });
  if (error) {
    if (error.code === "P0001") return { error: error.message };
    return { error: "We couldn’t save that. Please try again." };
  }

  revalidatePath("/dashboard");
  return { message: "Saved. Buyers see the new options straight away." };
}
