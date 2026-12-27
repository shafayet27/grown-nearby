"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { refundOrder, transferToSeller, type PaidOrder } from "@/lib/payments";
import { stripeConfigured } from "@/lib/stripe";
import { closeAccount } from "@/lib/account";
import { notifySellerRemoval } from "@/lib/email/notify";
import { notifyOrderStatus, notifySellerListingRemoved, notifySellerShopStatus } from "@/lib/email/notify";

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

// ---------- Suspending sellers and removing listings ----------

export type ModerationState = { error?: string; message?: string };

function reasonOf(formData: FormData) {
  return String(formData.get("reason") ?? "").trim().slice(0, 300);
}

// Hides a shop and its listings, and stops new orders. Orders already paid carry on as normal.
export async function suspendShop(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  const reason = reasonOf(formData);
  if (!UUID.test(id)) return { error: "That shop couldn’t be found." };
  if (reason.length < 3) return { error: "Please give a short reason. The seller will be told it." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_shop_suspended", { p_shop: id, p_suspended: true, p_reason: reason });
  if (error) return { error: "We couldn’t suspend that shop. Please try again." };

  await notifySellerShopStatus(id, true, reason);
  revalidatePath("/admin/sellers");
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath(`/shop/${id}`);
  return { message: "Suspended." };
}

export async function reinstateShop(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That shop couldn’t be found." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_shop_suspended", { p_shop: id, p_suspended: false, p_reason: "" });
  if (error) return { error: "We couldn’t reinstate that shop. Please try again." };

  await notifySellerShopStatus(id, false, "");
  revalidatePath("/admin/sellers");
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath(`/shop/${id}`);
  return { message: "Reinstated." };
}

// Takes a listing off the site for good (the seller can't bring it back by editing it)
export async function removeListing(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  const reason = reasonOf(formData);
  if (!UUID.test(id)) return { error: "That listing couldn’t be found." };
  if (reason.length < 3) return { error: "Please give a short reason. The seller will be told it." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_listing_removed", { p_listing: id, p_removed: true, p_reason: reason });
  if (error) return { error: "We couldn’t remove that listing. Please try again." };

  await notifySellerListingRemoved(id, true, reason);
  revalidatePath("/admin/listings");
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath(`/listing/${id}`);
  return { message: "Removed." };
}

// Puts a removed listing back into the review queue
export async function restoreListing(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That listing couldn’t be found." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_listing_removed", { p_listing: id, p_removed: false, p_reason: "" });
  if (error) return { error: "We couldn’t restore that listing. Please try again." };

  await notifySellerListingRemoved(id, false, "");
  revalidatePath("/admin/listings");
  revalidatePath("/dashboard");
  return { message: "Restored. It’s back in the review queue." };
}

// For when a buyer can't give their handover code (lost it, or the seller locked the order with wrong tries):
// completes the order without it and pays the seller. A reason is kept for your records.
export async function adminCompleteOrder(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  const reason = reasonOf(formData);
  if (!UUID.test(id)) return { error: "That order couldn’t be found." };
  if (reason.length < 3) return { error: "Please give a short reason for your records." };

  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select(ORDER_FIELDS).eq("id", id).maybeSingle();
  if (!order || order.status !== "ready" || order.payment_status !== "paid") {
    return { error: "Only paid orders marked as ready can be completed." };
  }
  const { data: shop } = await admin.from("shops").select("owner_id").eq("id", order.shop_id).maybeSingle();
  if (!shop?.owner_id) return { error: "That seller couldn’t be found." };

  const { data: updated, error } = await admin.rpc("admin_set_order_status", { p_order: id, p_status: "completed", p_actor: shop.owner_id });
  if (error || !updated) return { error: "We couldn’t complete that order. Please try again." };

  await admin.from("order_handover").update({ override_reason: reason }).eq("order_id", id);
  await notifyOrderStatus(id, "completed", shop.owner_id);
  if (stripeConfigured()) await transferToSeller(admin, updated as PaidOrder);

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { message: "Completed. The seller is being paid." };
}

// ---------- Seller removal requests ----------

export async function approveRemoval(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  const note = reasonOf(formData);
  if (!UUID.test(id)) return { error: "That request couldn’t be found." };

  const admin = createAdminClient();
  const { data: request } = await admin.from("seller_removal_requests").select("user_id,email,shop_name").eq("id", id).eq("status", "pending").maybeSingle();
  if (!request) return { error: "That request couldn’t be found." };

  const result = await closeAccount(request.user_id);
  if (result.error) return { error: `Not deleted. ${result.error.replace(/^Your shop has/, "The shop has").replace(/^You /, "The seller ")}` };

  await admin.from("seller_removal_requests").update({ status: "completed", admin_note: note, decided_at: new Date().toISOString() }).eq("id", id);
  await notifySellerRemoval(request.email, request.shop_name, null);
  revalidatePath("/admin/sellers");
  revalidatePath("/");
  return { message: "Account deleted." };
}

export async function declineRemoval(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  const id = String(formData.get("id") ?? "");
  const reason = reasonOf(formData);
  if (!UUID.test(id)) return { error: "That request couldn’t be found." };
  if (reason.length < 3) return { error: "Please give a short reason. The seller will be told it." };

  const supabase = await createClient();
  const { data: request } = await supabase.from("seller_removal_requests").select("email,shop_name").eq("id", id).maybeSingle();
  const { error } = await supabase.rpc("end_shop_removal", { p_id: id, p_status: "declined", p_note: reason });
  if (error) return { error: "We couldn’t decline that request. Please try again." };

  if (request) await notifySellerRemoval(request.email, request.shop_name, reason);
  revalidatePath("/admin/sellers");
  revalidatePath("/");
  return { message: "Declined." };
}

// ---------- Records past the seven year limit ----------

export async function clearExpiredRecords(_prev: ModerationState, formData: FormData): Promise<ModerationState> {
  if (!(await requireAdmin())) return { error: "You don’t have access to this." };
  if (!formData.get("confirm")) return { error: "Please tick the box first." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_clear_expired_records");
  if (error) return { error: "We couldn’t clear the records. Please try again." };

  revalidatePath("/admin/settings");
  return { message: "Expired records cleared." };
}
