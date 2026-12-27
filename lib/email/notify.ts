// SERVER ONLY. Works out who should hear about what, then sends it.
// Every function here is safe to call anywhere: if email isn't switched on yet it returns at once,
// and if anything goes wrong it is swallowed, so a failed email can never break an order or a payment.

import { createAdminClient } from "@/lib/supabase-admin";
import { getOrigin } from "@/lib/origin";
import { emailEnabled, sendEmail } from "@/lib/email/send";
import { renderHtml, renderText, type EmailContent } from "@/lib/email/layout";
import * as t from "@/lib/email/templates";
import type { EmailOrder } from "@/lib/email/templates";

type Admin = ReturnType<typeof createAdminClient>;

type OrderRecord = {
  id: string;
  number: number;
  status: string;
  payment_status: string;
  buyer_id: string;
  shop_id: string;
  delivery_method: string;
  courier: string | null;
  delivery_fee_pence: number;
  subtotal_pence: number;
  total_pence: number;
  commission_pence: number;
  seller_amount_pence: number;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string | null;
  delivery_postcode: string | null;
  note: string | null;
  shops: { name: string; area: string; owner_id: string | null };
  order_items: { title: string; unit: string; price_pence: number; quantity: number }[];
};

const ORDER_COLS =
  "id,number,status,payment_status,buyer_id,shop_id,delivery_method,courier,delivery_fee_pence,subtotal_pence,total_pence,commission_pence,seller_amount_pence," +
  "buyer_name,buyer_phone,delivery_address,delivery_postcode,note,shops(name,area,owner_id),order_items(title,unit,price_pence,quantity)";

async function siteUrl() {
  const fixed = process.env.SITE_URL?.replace(/\/+$/, "");
  if (fixed) return fixed;
  try {
    return await getOrigin();
  } catch {
    return "https://grown-nearby.vercel.app";
  }
}

async function safely(job: () => Promise<void>) {
  if (!emailEnabled()) return;
  try {
    await job();
  } catch {
    // Emails are a courtesy: never let one break the order flow
  }
}

async function userInfo(admin: Admin, id: string | null | undefined) {
  if (!id) return null;
  const { data } = await admin.auth.admin.getUserById(id);
  const email = data.user?.email;
  if (!email) return null;
  const name = (data.user?.user_metadata as { full_name?: string } | undefined)?.full_name;
  return { email, name: name || "" };
}

async function loadOrder(admin: Admin, orderId: string) {
  const { data } = await admin.from("orders").select(ORDER_COLS).eq("id", orderId).maybeSingle();
  const row = data as unknown as OrderRecord | null;
  if (!row) return null;

  const [{ data: contact }, { data: option }, { data: handover }] = await Promise.all([
    admin.from("shop_contact").select("phone").eq("shop_id", row.shop_id).maybeSingle(),
    admin.from("delivery_options").select("notes").eq("shop_id", row.shop_id).eq("method", row.delivery_method).maybeSingle(),
    admin.from("order_handover").select("code").eq("order_id", row.id).maybeSingle(),
  ]);

  const order: EmailOrder = {
    id: row.id,
    number: row.number,
    deliveryMethod: row.delivery_method,
    courier: row.courier,
    deliveryFeePence: row.delivery_fee_pence,
    subtotalPence: row.subtotal_pence,
    totalPence: row.total_pence,
    commissionPence: row.commission_pence,
    sellerAmountPence: row.seller_amount_pence,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    deliveryAddress: row.delivery_address,
    deliveryPostcode: row.delivery_postcode,
    note: row.note,
    shopName: row.shops.name,
    shopArea: row.shops.area,
    sellerPhone: (contact as { phone?: string } | null)?.phone ?? null,
    deliveryNotes: (option as { notes?: string | null } | null)?.notes || null,
    handoverCode: (handover as { code?: string } | null)?.code ?? null,
    items: row.order_items.map((i) => ({ title: i.title, unit: i.unit, pricePence: i.price_pence, quantity: i.quantity })),
  };
  return { row, order };
}

async function deliver(to: string | string[], content: EmailContent, site: string, reason: string) {
  await sendEmail({
    to,
    subject: content.subject,
    html: renderHtml(content, { siteUrl: site, reason }),
    text: renderText(content, { siteUrl: site, reason }),
  });
}

const BUYER_WHY = "You’re getting this email because of an order you placed on Grown Nearby.";
const SELLER_WHY = "You’re getting this email because you sell on Grown Nearby.";
const ADMIN_WHY = "You’re getting this email because you run Grown Nearby.";

function adminRecipients() {
  return (process.env.ADMIN_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// ---------- Called from the order flow ----------

// Payment went through: tell the buyer, and tell each seller they have a new order
export async function notifyOrdersPaid(orderIds: string[]) {
  await safely(async () => {
    if (orderIds.length === 0) return;
    const admin = createAdminClient();
    const site = await siteUrl();
    for (const id of orderIds) {
      const loaded = await loadOrder(admin, id);
      if (!loaded) continue;
      const buyer = await userInfo(admin, loaded.row.buyer_id);
      const seller = await userInfo(admin, loaded.row.shops.owner_id);
      if (buyer) await deliver(buyer.email, t.buyerOrderConfirmation(loaded.order, site, loaded.order.buyerName), site, BUYER_WHY);
      if (seller) await deliver(seller.email, t.sellerNewOrder(loaded.order, site), site, SELLER_WHY);
    }
  });
}

// A seller moved an order forward, or the buyer cancelled
export async function notifyOrderStatus(orderId: string, status: string, actorId: string) {
  await safely(async () => {
    const admin = createAdminClient();
    const loaded = await loadOrder(admin, orderId);
    if (!loaded || loaded.row.payment_status !== "paid") return; // nobody is told about unpaid orders
    const site = await siteUrl();

    if (status === "confirmed" || status === "ready" || status === "completed") {
      const buyer = await userInfo(admin, loaded.row.buyer_id);
      if (buyer) await deliver(buyer.email, t.buyerOrderUpdate(loaded.order, status, site, loaded.order.buyerName), site, BUYER_WHY);
    }

    // If the buyer cancelled, the seller needs to know. (If the seller cancelled, the buyer gets the refund email.)
    if (status === "cancelled" && actorId === loaded.row.buyer_id) {
      const seller = await userInfo(admin, loaded.row.shops.owner_id);
      if (seller) await deliver(seller.email, t.sellerOrderCancelled(loaded.order, site), site, SELLER_WHY);
    }
  });
}

// The money went back to the buyer
export async function notifyRefunded(orderId: string) {
  await safely(async () => {
    const admin = createAdminClient();
    const loaded = await loadOrder(admin, orderId);
    if (!loaded) return;
    const site = await siteUrl();
    const buyer = await userInfo(admin, loaded.row.buyer_id);
    if (buyer) await deliver(buyer.email, t.buyerRefund(loaded.order, site, loaded.order.buyerName), site, BUYER_WHY);
  });
}

// The seller was paid
export async function notifyPayoutSent(orderId: string) {
  await safely(async () => {
    const admin = createAdminClient();
    const loaded = await loadOrder(admin, orderId);
    if (!loaded) return;
    const site = await siteUrl();
    const seller = await userInfo(admin, loaded.row.shops.owner_id);
    if (seller) await deliver(seller.email, t.sellerPayoutSent(loaded.order, site), site, SELLER_WHY);
  });
}

// ---------- Alerts to you ----------

export async function notifyAdminProblem(orderId: string, kind: "payout" | "refund") {
  await safely(async () => {
    const to = adminRecipients();
    if (to.length === 0) return;
    const admin = createAdminClient();
    const loaded = await loadOrder(admin, orderId);
    if (!loaded) return;
    const site = await siteUrl();
    await deliver(to, t.adminProblem(kind, loaded.order, site), site, ADMIN_WHY);
  });
}

export async function notifyAdminListing(listingId: string) {
  await safely(async () => {
    const to = adminRecipients();
    if (to.length === 0) return;
    const admin = createAdminClient();
    const { data } = await admin.from("listings").select("title,shops(name)").eq("id", listingId).maybeSingle();
    const row = data as unknown as { title: string; shops: { name: string } } | null;
    if (!row) return;
    const site = await siteUrl();
    await deliver(to, t.adminListingWaiting(row.title, row.shops.name, site), site, ADMIN_WHY);
  });
}

export async function notifyAdminNewSeller(ownerId: string) {
  await safely(async () => {
    const to = adminRecipients();
    if (to.length === 0) return;
    const admin = createAdminClient();
    const { data } = await admin.from("shops").select("name,area").eq("owner_id", ownerId).maybeSingle();
    const shop = data as { name: string; area: string } | null;
    if (!shop) return;
    const owner = await userInfo(admin, ownerId);
    const site = await siteUrl();
    await deliver(to, t.adminNewSeller(shop.name, shop.area, owner?.email ?? "unknown", site), site, ADMIN_WHY);
  });
}

// ---------- Moderation: tell the seller what happened ----------

export async function notifySellerShopStatus(shopId: string, suspended: boolean, reason: string) {
  await safely(async () => {
    const admin = createAdminClient();
    const { data } = await admin.from("shops").select("name,owner_id").eq("id", shopId).maybeSingle();
    const shop = data as { name: string; owner_id: string | null } | null;
    if (!shop) return;
    const seller = await userInfo(admin, shop.owner_id);
    if (!seller) return;
    const site = await siteUrl();
    await deliver(seller.email, suspended ? t.sellerShopSuspended(shop.name, reason, site) : t.sellerShopReinstated(shop.name, site), site, SELLER_WHY);
  });
}

export async function notifySellerListingRemoved(listingId: string, removed: boolean, reason: string) {
  await safely(async () => {
    const admin = createAdminClient();
    const { data } = await admin.from("listings").select("title,shops(owner_id)").eq("id", listingId).maybeSingle();
    const row = data as unknown as { title: string; shops: { owner_id: string | null } } | null;
    if (!row) return;
    const seller = await userInfo(admin, row.shops.owner_id);
    if (!seller) return;
    const site = await siteUrl();
    await deliver(seller.email, removed ? t.sellerListingRemoved(row.title, reason, site) : t.sellerListingRestored(row.title, site), site, SELLER_WHY);
  });
}

// ---------- Seller removal requests ----------

export async function notifyAdminRemovalRequest(shopId: string) {
  await safely(async () => {
    const to = adminRecipients();
    if (to.length === 0) return;
    const admin = createAdminClient();
    const { data } = await admin.from("shops").select("name").eq("id", shopId).maybeSingle();
    if (!data) return;
    const site = await siteUrl();
    await deliver(to, t.adminRemovalRequest(data.name as string, site), site, ADMIN_WHY);
  });
}

// declinedReason is null when the account has been deleted
export async function notifySellerRemoval(email: string, shopName: string, declinedReason: string | null) {
  await safely(async () => {
    const site = await siteUrl();
    const content = declinedReason === null ? t.sellerRemovalDone(shopName) : t.sellerRemovalDeclined(shopName, declinedReason, site);
    await deliver(email, content, site, SELLER_WHY);
  });
}
