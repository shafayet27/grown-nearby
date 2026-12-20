"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/auth/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { refundOrder, startCheckout, transferToSeller, type PaidOrder } from "@/lib/payments";
import { stripeConfigured } from "@/lib/stripe";
import { notifyOrderStatus } from "@/lib/email/notify";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refresh() {
  revalidatePath("/orders");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard");
}

type Applied = { ok: boolean };

// Moves an order to its next status, then moves any money. The database decides who may do what.
async function applyStatus(id: string, status: string, userId: string): Promise<Applied> {
  const supabase = await createClient();

  // Only people who can already see this order may change it
  const { data: visible } = await supabase.from("orders").select("id").eq("id", id).maybeSingle();
  if (!visible) return { ok: false };

  const admin = createAdminClient();
  const { data: updated, error } = await admin.rpc("admin_set_order_status", {
    p_order: id,
    p_status: status,
    p_actor: userId,
  });
  if (error || !updated) return { ok: false };

  const order = updated as PaidOrder & { status: string };
  await notifyOrderStatus(id, status, userId); // before any refund, so the order still shows as paid
  if (order.payment_status === "paid" && stripeConfigured()) {
    if (status === "cancelled") await refundOrder(admin, order);
    if (status === "completed") await transferToSeller(admin, order);
  }
  return { ok: true };
}

// Buyers (cancel) and sellers (confirm, ready, cancel, and complete for courier orders) change an order's status here.
// Collection and seller-delivery orders can only be completed with the buyer's handover code (see completeWithCode).
export async function setOrderStatus(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID.test(id)) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;

  if (status === "completed") {
    const admin = createAdminClient();
    const { data: o } = await admin.from("orders").select("delivery_method").eq("id", id).maybeSingle();
    if (!o || o.delivery_method !== "courier") return; // those need the code
  }

  await applyStatus(id, status, userId);
  refresh();
}

export type HandoverState = { error?: string; message?: string };

// The seller hands the order over, asks the buyer for their 4-digit code, and types it in.
// A correct code marks the order completed, which pays the seller.
export async function completeWithCode(_prev: HandoverState, formData: FormData): Promise<HandoverState> {
  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  if (!UUID.test(id)) return { error: "That order couldn’t be found." };
  if (!/^\d{4}$/.test(code)) return { error: "Please enter the buyer’s 4-digit code." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in first." };

  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("shop_id,delivery_method,status,payment_status")
    .eq("id", id)
    .maybeSingle();
  if (!o) return { error: "That order couldn’t be found." };

  const { data: shop } = await admin.from("shops").select("owner_id").eq("id", o.shop_id).maybeSingle();
  if (!shop || shop.owner_id !== userId) return { error: "That order couldn’t be found." };
  if (o.delivery_method === "courier") return { error: "Courier orders don’t use a code." };
  if (o.payment_status !== "paid" || o.status !== "ready") return { error: "Mark the order as ready first." };

  const { data: result } = await admin.rpc("verify_handover_code", { p_order: id, p_code: code });
  if (result === "locked") {
    return { error: "Too many wrong codes, so this order is locked. Please contact us and we’ll sort it out." };
  }
  if (typeof result === "string" && result.startsWith("wrong:")) {
    const left = Number(result.split(":")[1]);
    return { error: `That code doesn’t match. ${left} ${left === 1 ? "try" : "tries"} left. Please check it with the buyer.` };
  }
  if (result !== "ok") return { error: "We couldn’t check that code. Please contact us." };

  const applied = await applyStatus(id, "completed", userId);
  refresh();
  return applied.ok ? { message: "Handed over. Your payout is on its way." } : { error: "Something went wrong. Please try again." };
}

// Pays for an order that was placed but not paid yet
export async function payNow(formData: FormData): Promise<void> {
  const group = String(formData.get("group") ?? "");
  if (!UUID.test(group)) redirect("/orders");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login?next=/orders");
  if (!stripeConfigured()) redirect("/orders?payment=unavailable");

  let url: string | undefined;
  try {
    const res = await startCheckout(supabase, group, claims.sub, claims.email as string | undefined);
    url = res.url;
  } catch {
    url = undefined;
  }
  if (!url) redirect("/orders?payment=error");
  redirect(url);
}

// If a seller's payout didn't go through, try again
export async function retryPayout(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return;

  // RLS only lets the shop's owner (or the buyer) see the order
  const { data: mine } = await supabase.from("shops").select("id").eq("owner_id", data.claims.sub).maybeSingle();
  if (!mine || !stripeConfigured()) return;

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id,shop_id,payment_status,total_pence,seller_amount_pence,payment_group,stripe_payment_intent,stripe_charge,status,payout_status")
    .eq("id", id)
    .eq("shop_id", mine.id)
    .maybeSingle();

  if (order && order.status === "completed" && order.payment_status === "paid" && order.payout_status !== "paid") {
    await transferToSeller(admin, order as PaidOrder);
  }
  refresh();
}
