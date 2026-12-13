"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { refundOrder, transferToSeller, type PaidOrder } from "@/lib/payments";
import { stripeConfigured } from "@/lib/stripe";

export type ReviewState = { error?: string; message?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function reviewListing(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return { error: "You don’t have access to this." };

  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  const verified = Boolean(formData.get("organic_verified"));

  if (!UUID.test(id)) return { error: "That listing couldn’t be found." };
  if (decision !== "approve" && decision !== "reject") return { error: "Please choose approve or reject." };
  if (decision === "reject" && note.length < 3) {
    return { error: "Please add a short reason so the seller knows what to fix." };
  }

  const { error } = await supabase.rpc("review_listing", {
    p_listing: id,
    p_status: decision === "approve" ? "approved" : "rejected",
    p_note: note,
    p_organic_verified: verified,
  });
  if (error) return { error: "We couldn’t save that decision. Please try again." };

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath("/");
  return { message: decision === "approve" ? "Approved." : "Rejected." };
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return false;
  const { data: ok } = await supabase.rpc("is_admin");
  return Boolean(ok);
}

const ORDER_FIELDS =
  "id,shop_id,status,payment_status,payout_status,total_pence,seller_amount_pence,payment_group,stripe_payment_intent,stripe_charge";

// Try a seller payout again (for completed orders whose payout didn't go through)
export async function adminRetryPayout(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id) || !(await requireAdmin()) || !stripeConfigured()) return;

  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select(ORDER_FIELDS).eq("id", id).maybeSingle();
  if (order && order.status === "completed" && order.payment_status === "paid" && order.payout_status !== "paid") {
    await transferToSeller(admin, order as PaidOrder);
  }
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

// Try a refund again (for cancelled orders that were paid but not refunded)
export async function adminRetryRefund(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id) || !(await requireAdmin()) || !stripeConfigured()) return;

  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select(ORDER_FIELDS).eq("id", id).maybeSingle();
  if (order && order.status === "cancelled" && order.payment_status === "paid") {
    await refundOrder(admin, order as PaidOrder);
  }
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

export type CommissionState = { error?: string; message?: string };

// Changes the commission Grown Nearby takes. It only applies to orders placed from now on.
export async function updateCommission(_prev: CommissionState, formData: FormData): Promise<CommissionState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };

  const percent = Math.round(parseFloat(String(formData.get("percent") ?? "")) * 100) / 100;
  if (!Number.isFinite(percent) || percent < 0 || percent > 30) {
    return { error: "Please enter a percentage between 0 and 30." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("platform_settings").update({ commission_percent: percent }).eq("id", 1);
  if (error) return { error: "We couldn’t save that. Please try again." };

  revalidatePath("/admin/settings");
  return { message: `Saved. New orders will use ${percent}%.` };
}
