"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";
import { checkArea, tidyPostcode } from "@/lib/postcode";
import { business } from "@/lib/business";
import { tidyPhone } from "@/lib/contact";
import { notifyAdminNewSeller } from "@/lib/email/notify";

export type ShopState = { error?: string };
export type AddressState = { error?: string; message?: string };

type Option = { method: string; fee_pence: number; courier?: string; notes: string };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

// "2.50" -> 250. Returns NaN for anything silly.
function pence(fd: FormData, key: string) {
  const n = Math.round(parseFloat(text(fd, key) || "0") * 100);
  return Number.isFinite(n) && n >= 0 && n <= 5000 ? n : NaN;
}

export async function createShop(_prev: ShopState, formData: FormData): Promise<ShopState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const name = text(formData, "name");
  const description = text(formData, "description");
  const line1 = text(formData, "address_line1");
  const line2 = text(formData, "address_line2");
  const pc = tidyPostcode(text(formData, "postcode"));
  const phone = tidyPhone(text(formData, "phone"));

  if (name.length < 3 || name.length > 60) return { error: "Your shop name needs to be 3 to 60 characters." };
  if (description.length > 500) return { error: "Please keep the description under 500 characters." };
  if (line1.length < 3 || line1.length > 100) return { error: "Please enter your house number and street." };
  if (line2.length > 100) return { error: "Address line 2 is too long." };
  if (!pc) return { error: "Please enter a valid postcode." };
  if (!phone) return { error: "Please enter a phone number buyers can reach you on." };
  if (!formData.get("confirm_food")) {
    return { error: "Please confirm your food business registration to open your shop." };
  }

  if (!formData.get("accept_seller_terms")) return { error: "Please accept the Seller terms to open your shop." };

  const area = await checkArea(pc);
  if (!area.ok) return { error: area.error };

  const address = [line1, line2, "Birmingham"].filter(Boolean).join(", ");

  const options: Option[] = [];

  if (formData.get("collection")) {
    options.push({ method: "collection", fee_pence: 0, notes: text(formData, "collection_notes").slice(0, 200) });
  }
  if (formData.get("delivery")) {
    const fee = pence(formData, "delivery_fee");
    if (Number.isNaN(fee)) return { error: "Please enter a delivery fee between £0 and £50." };
    options.push({ method: "seller_delivery", fee_pence: fee, notes: text(formData, "delivery_notes").slice(0, 200) });
  }
  if (formData.get("courier")) {
    const provider = text(formData, "courier_provider");
    if (provider !== "evri" && provider !== "dpd") return { error: "Please choose Evri or DPD." };
    const fee = pence(formData, "courier_fee");
    if (Number.isNaN(fee)) return { error: "Please enter a postage charge between £0 and £50." };
    options.push({ method: "courier", fee_pence: fee, courier: provider, notes: text(formData, "courier_notes").slice(0, 200) });
  }

  if (options.length === 0) return { error: "Choose at least one way for buyers to get your food." };

  const { error } = await supabase.rpc("create_shop", {
    p_name: name,
    p_description: description,
    p_address: address,
    p_postcode: pc,
    p_options: options,
  });

  if (error) {
    if (error.code === "P0001") return { error: error.message }; // our own friendly messages
    if (error.code === "23505") return { error: "You already have a shop." };
    return { error: "Something went wrong setting up your shop. Please try again." };
  }

  // Save the contact number (buyers see it only on their own paid orders)
  await supabase.rpc("set_shop_phone", { p_phone: phone });
  await notifyAdminNewSeller(data.claims.sub);

  // Keep a record of when the seller terms were accepted, and which version
  await supabase.auth.updateUser({
    data: { seller_terms_accepted_at: new Date().toISOString(), seller_terms_version: business.version },
  });

  redirect("/dashboard");
}

// Lets a seller change their private address and postcode later (the public area updates with it)
export async function updateAddress(_prev: AddressState, formData: FormData): Promise<AddressState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Please sign in first." };

  const address = text(formData, "address");
  const pc = tidyPostcode(text(formData, "postcode"));

  if (address.length < 5 || address.length > 200) return { error: "Please enter your house number and street." };
  if (!pc) return { error: "Please enter a valid postcode." };

  const area = await checkArea(pc);
  if (!area.ok) return { error: area.error };

  const full = /,\s*Birmingham$/i.test(address) ? address : `${address}, Birmingham`;

  const { error } = await supabase.rpc("update_shop_address", { p_address: full, p_postcode: pc });
  if (error) {
    if (error.code === "P0001") return { error: error.message };
    return { error: "We couldn’t save your address. Please try again." };
  }

  revalidatePath("/dashboard");
  return { message: "Address updated." };
}
