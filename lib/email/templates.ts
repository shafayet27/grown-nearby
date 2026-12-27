// The wording of every shop email. Change the words here; the look is in layout.ts.

import { methodLabel, readyLabel } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import type { Block, EmailContent } from "@/lib/email/layout";

export type EmailOrder = {
  id: string;
  number: number;
  deliveryMethod: string;
  courier: string | null;
  deliveryFeePence: number;
  subtotalPence: number;
  totalPence: number;
  commissionPence: number;
  sellerAmountPence: number;
  buyerName: string;
  buyerPhone: string;
  deliveryAddress: string | null;
  deliveryPostcode: string | null;
  note: string | null;
  shopName: string;
  shopArea: string;
  sellerPhone: string | null;
  deliveryNotes: string | null;
  handoverCode: string | null;
  items: { title: string; unit: string; pricePence: number; quantity: number }[];
};

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

function itemLines(o: EmailOrder): Block {
  return {
    type: "lines",
    rows: [
      ...o.items.map((i) => ({
        label: `${i.quantity} × ${i.title} (${pounds(i.pricePence)} ${i.unit})`,
        value: pounds(i.pricePence * i.quantity),
      })),
      { label: "Items", value: pounds(o.subtotalPence), rule: true },
      { label: methodLabel(o.deliveryMethod, o.courier), value: o.deliveryFeePence === 0 ? "Free" : pounds(o.deliveryFeePence) },
      { label: "Total", value: pounds(o.totalPence), strong: true, rule: true },
    ],
  };
}

// The buyer's secret code, shown for collection and seller-delivery orders
function codeBlocks(code: string): Block[] {
  return [
    { type: "facts", title: "Your handover code", rows: [["Give this to the seller when you receive your food", code.split("").join(" ")]] },
    { type: "note", text: "Only share the code once you have your food in your hands. It’s how we know your order arrived, and it’s what releases the seller’s payment." },
  ];
}

function sellerBox(o: EmailOrder): Block {
  const rows: [string, string][] = [["Sold by", `${o.shopName} (Birmingham ${o.shopArea})`]];
  if (o.sellerPhone) rows.push(["Seller’s contact number", o.sellerPhone]);
  return { type: "facts", title: "Your seller", rows };
}

// ---------- Emails to the buyer ----------

export function buyerOrderConfirmation(o: EmailOrder, site: string, buyerName: string): EmailContent {
  const how =
    o.deliveryMethod === "collection"
      ? "The seller will confirm your order and get in touch to arrange collection."
      : o.deliveryMethod === "seller_delivery"
        ? "The seller will confirm your order and deliver it to you themselves."
        : "The seller will confirm your order and post it to you.";
  const blocks: Block[] = [
    { type: "p", text: `Hi ${first(buyerName)}, thank you for your order. Your payment went through and we’ve sent your order to ${o.shopName}. ${how}` },
    itemLines(o),
    sellerBox(o),
  ];
  if (o.deliveryNotes) blocks.push({ type: "note", text: `From the seller: ${o.deliveryNotes}` });
  if (o.deliveryAddress) {
    blocks.push({ type: "facts", title: "Delivering to", rows: [["Address", `${o.deliveryAddress}\n${o.deliveryPostcode ?? ""}`.trim()]] });
  }
  if (o.deliveryMethod !== "courier" && o.handoverCode) blocks.push(...codeBlocks(o.handoverCode));
  blocks.push({ type: "button", label: "View my order", url: `${site}/orders` });
  blocks.push({
    type: "note",
    text: "Please check the allergen information on your order before you eat. If something is wrong with your order, contact the seller first using the number above.",
  });
  return {
    subject: `Order #${o.number} confirmed`,
    preheader: `Thanks for your order from ${o.shopName}.`,
    heading: "Thank you for your order",
    blocks,
  };
}

export function buyerOrderUpdate(o: EmailOrder, kind: "confirmed" | "ready" | "completed", site: string, buyerName: string): EmailContent {
  const hello = `Hi ${first(buyerName)},`;
  let heading: string;
  let line: string;
  let subject: string;

  if (kind === "confirmed") {
    heading = "The seller has confirmed your order";
    subject = `Order #${o.number} confirmed by the seller`;
    line = `${o.shopName} has confirmed order #${o.number} and is getting it ready.`;
  } else if (kind === "ready") {
    const label = readyLabel(o.deliveryMethod);
    heading = o.deliveryMethod === "collection" ? "Your order is ready for collection" : o.deliveryMethod === "seller_delivery" ? "Your order is on its way" : "Your order has been posted";
    subject = `Order #${o.number}: ${label.toLowerCase()}`;
    line =
      o.deliveryMethod === "collection"
        ? `Order #${o.number} from ${o.shopName} is ready. Please get in touch with the seller to arrange collection if you haven’t already.`
        : o.deliveryMethod === "seller_delivery"
          ? `${o.shopName} is bringing order #${o.number} to you now.`
          : `${o.shopName} has posted order #${o.number} with ${o.courier === "dpd" ? "DPD" : "Evri"}.`;
  } else {
    heading = "Your order is complete";
    subject = `Order #${o.number} completed`;
    line = `Order #${o.number} from ${o.shopName} is now marked as complete. We hope you enjoy it.`;
  }

  const blocks: Block[] = [{ type: "p", text: `${hello} ${line}` }, sellerBox(o)];
  if (kind === "ready" && o.deliveryMethod !== "courier" && o.handoverCode) blocks.push(...codeBlocks(o.handoverCode));
  blocks.push({ type: "button", label: "View my order", url: `${site}/orders` });
  if (kind === "completed") {
    blocks.push({ type: "note", text: "If anything isn’t right, please contact the seller first. You can also read our refund policy on the website." });
  }
  return { subject, preheader: line, heading, blocks };
}

export function buyerRefund(o: EmailOrder, site: string, buyerName: string): EmailContent {
  const line = `Order #${o.number} from ${o.shopName} was cancelled, and we’ve refunded ${pounds(o.totalPence)} to the card you paid with.`;
  return {
    subject: `Refund issued for order #${o.number}`,
    preheader: `${pounds(o.totalPence)} is on its way back to you.`,
    heading: "Your refund is on its way",
    blocks: [
      { type: "p", text: `Hi ${first(buyerName)}, ${line}` },
      {
        type: "lines",
        rows: [
          { label: "Items", value: pounds(o.subtotalPence) },
          { label: methodLabel(o.deliveryMethod, o.courier), value: o.deliveryFeePence === 0 ? "Free" : pounds(o.deliveryFeePence) },
          { label: "Refunded", value: pounds(o.totalPence), strong: true, rule: true },
        ],
      },
      { type: "note", text: "Refunds usually reach your account within 5 to 10 working days, depending on your bank." },
      { type: "button", label: "View my orders", url: `${site}/orders` },
    ],
  };
}

// ---------- Emails to the seller ----------

export function sellerNewOrder(o: EmailOrder, site: string): EmailContent {
  const blocks: Block[] = [
    { type: "p", text: `You have a new paid order from ${o.buyerName}. Please confirm it as soon as you can so they know it’s being prepared.` },
    {
      type: "lines",
      rows: [
        ...o.items.map((i) => ({ label: `${i.quantity} × ${i.title}`, value: pounds(i.pricePence * i.quantity) })),
        { label: "Items", value: pounds(o.subtotalPence), rule: true },
        { label: methodLabel(o.deliveryMethod, o.courier), value: o.deliveryFeePence === 0 ? "Free" : pounds(o.deliveryFeePence) },
        { label: "Commission", value: `−${pounds(o.commissionPence)}` },
        { label: "You receive", value: pounds(o.sellerAmountPence), strong: true, rule: true },
      ],
    },
    {
      type: "facts",
      title: "Buyer",
      rows: [
        ["Name", o.buyerName],
        ["Phone", o.buyerPhone],
        ...(o.deliveryAddress ? ([["Deliver to", `${o.deliveryAddress}\n${o.deliveryPostcode ?? ""}`.trim()]] as [string, string][]) : []),
        ...(o.note ? ([["Note from the buyer", o.note]] as [string, string][]) : []),
      ],
    },
    { type: "button", label: "View order and confirm", url: `${site}/dashboard/orders` },
    {
      type: "note",
      text:
        o.deliveryMethod === "courier"
          ? "You’re paid when you mark the order as completed. Please check allergens with the buyer if they’ve left a note about them."
          : "You’re paid when you hand the order over and enter the buyer’s 4-digit code, which they can see on their order. Please check allergens with the buyer if they’ve left a note about them.",
    },
  ];
  return {
    subject: `New order #${o.number}: ${pounds(o.totalPence)}`,
    preheader: `${o.buyerName} has paid for ${o.items.length} item${o.items.length === 1 ? "" : "s"}.`,
    heading: "You have a new order",
    blocks,
  };
}

export function sellerOrderCancelled(o: EmailOrder, site: string): EmailContent {
  return {
    subject: `Order #${o.number} was cancelled`,
    preheader: `${o.buyerName} cancelled order #${o.number}.`,
    heading: "An order was cancelled",
    blocks: [
      { type: "p", text: `${o.buyerName} has cancelled order #${o.number}. The buyer has been refunded in full, so there’s nothing you need to do and no payout is due for this order.` },
      { type: "lines", rows: o.items.map((i) => ({ label: `${i.quantity} × ${i.title}`, value: pounds(i.pricePence * i.quantity) })) },
      { type: "button", label: "View my orders", url: `${site}/dashboard/orders` },
    ],
  };
}

export function sellerPayoutSent(o: EmailOrder, site: string): EmailContent {
  return {
    subject: `Payout sent for order #${o.number}`,
    preheader: `${pounds(o.sellerAmountPence)} is on its way to your Stripe account.`,
    heading: "Your payout has been sent",
    blocks: [
      { type: "p", text: `We’ve sent ${pounds(o.sellerAmountPence)} for order #${o.number} to your Stripe account. Stripe pays it into your bank account on your payout schedule.` },
      {
        type: "lines",
        rows: [
          { label: "Items", value: pounds(o.subtotalPence) },
          { label: "Commission", value: `−${pounds(o.commissionPence)}` },
          { label: "Delivery you charged", value: pounds(o.deliveryFeePence) },
          { label: "Paid to you", value: pounds(o.sellerAmountPence), strong: true, rule: true },
        ],
      },
      { type: "button", label: "See my payments", url: `${site}/dashboard/payments` },
    ],
  };
}

// ---------- Emails to you (the admin) ----------

export function adminListingWaiting(title: string, shopName: string, site: string): EmailContent {
  return {
    subject: `Listing waiting for approval: ${title}`,
    preheader: `${shopName} added a new listing.`,
    heading: "A listing is waiting for approval",
    blocks: [
      { type: "facts", rows: [["Listing", title], ["Shop", shopName]] },
      { type: "p", text: "It won’t show on the site until you approve it. Photos may still be uploading, so check that it has at least one." },
      { type: "button", label: "Review listings", url: `${site}/admin/listings` },
    ],
  };
}

export function adminProblem(kind: "payout" | "refund", o: EmailOrder, site: string): EmailContent {
  const what = kind === "payout" ? "A seller payout failed" : "A refund failed";
  return {
    subject: `${what}: order #${o.number}`,
    preheader: `Order #${o.number} from ${o.shopName} needs attention.`,
    heading: what,
    blocks: [
      {
        type: "p",
        text:
          kind === "payout"
            ? `The payout for order #${o.number} (${pounds(o.sellerAmountPence)} to ${o.shopName}) didn’t go through. The seller may not have finished payout set-up with Stripe.`
            : `The refund for cancelled order #${o.number} (${pounds(o.totalPence)}) didn’t go through, so the buyer hasn’t been refunded yet.`,
      },
      { type: "button", label: "Open orders", url: `${site}/admin/orders` },
      { type: "note", text: "Use Retry on the order once the cause is fixed. Check the Stripe dashboard if it keeps failing." },
    ],
  };
}

export function adminNewSeller(shopName: string, area: string, ownerEmail: string, site: string): EmailContent {
  return {
    subject: `New seller joined: ${shopName}`,
    preheader: `${shopName} (Birmingham ${area}) has opened a shop.`,
    heading: "A new seller has joined",
    blocks: [
      { type: "facts", rows: [["Shop", shopName], ["Area", `Birmingham ${area}`], ["Account email", ownerEmail]] },
      { type: "button", label: "View sellers", url: `${site}/admin/sellers` },
      { type: "note", text: "They’ve confirmed they’re registered as a food business. You may want to check their listings carefully when the first ones arrive." },
    ],
  };
}

// ---------- Moderation emails to the seller ----------

export function sellerShopSuspended(shopName: string, reason: string, site: string): EmailContent {
  return {
    subject: "Your Grown Nearby shop has been suspended",
    preheader: `${shopName} is hidden while we look into this.`,
    heading: "Your shop has been suspended",
    blocks: [
      { type: "p", text: `We’ve suspended ${shopName}. Your shop and listings are hidden from buyers, and nobody can place new orders with you for now.` },
      { type: "facts", rows: [["Reason", reason]] },
      { type: "p", text: "Any orders that were already paid for are unaffected. Please carry on looking after those buyers as normal." },
      { type: "button", label: "Contact us", url: `${site}/contact` },
      { type: "note", text: "If you think this is a mistake, or you’ve fixed the problem, get in touch and we’ll take another look." },
    ],
  };
}

export function sellerShopReinstated(shopName: string, site: string): EmailContent {
  return {
    subject: "Your Grown Nearby shop is back",
    preheader: `${shopName} is visible to buyers again.`,
    heading: "Your shop is back",
    blocks: [
      { type: "p", text: `Good news: ${shopName} has been reinstated. Your listings are visible to buyers again and you can take orders.` },
      { type: "button", label: "Open my shop manager", url: `${site}/dashboard` },
    ],
  };
}

export function sellerListingRemoved(title: string, reason: string, site: string): EmailContent {
  return {
    subject: `A listing was removed: ${title}`,
    preheader: "We’ve taken one of your listings off Grown Nearby.",
    heading: "A listing was removed",
    blocks: [
      { type: "p", text: `We’ve removed “${title}” from Grown Nearby, so buyers can no longer see or order it.` },
      { type: "facts", rows: [["Reason", reason]] },
      { type: "button", label: "View my listings", url: `${site}/dashboard/listings` },
      { type: "note", text: "If you think this is a mistake, please get in touch using the Contact page and we’ll take another look." },
    ],
  };
}

export function sellerListingRestored(title: string, site: string): EmailContent {
  return {
    subject: `A listing was restored: ${title}`,
    preheader: "It’s back in the review queue.",
    heading: "A listing was restored",
    blocks: [
      { type: "p", text: `“${title}” has been restored and is back in our review queue. It will show to buyers once it’s approved.` },
      { type: "button", label: "View my listings", url: `${site}/dashboard/listings` },
    ],
  };
}

// ---------- Seller removal requests ----------

export function adminRemovalRequest(shopName: string, site: string): EmailContent {
  return {
    subject: `Removal request: ${shopName}`,
    preheader: `${shopName} has asked to leave Grown Nearby.`,
    heading: "A seller has asked to be removed",
    blocks: [
      { type: "p", text: `${shopName} has asked for their shop and account to be deleted. The shop is paused. Please complete the request within one month.` },
      { type: "button", label: "Review the request", url: `${site}/admin/sellers` },
    ],
  };
}

export function sellerRemovalDone(shopName: string): EmailContent {
  return {
    subject: "Your Grown Nearby account has been deleted",
    preheader: `${shopName} has been removed.`,
    heading: "Your account has been deleted",
    blocks: [{ type: "p", text: `We’ve removed ${shopName} and deleted your account, as you asked. We keep the order and payment records the law requires. Thank you for selling with us.` }],
  };
}

export function sellerRemovalDeclined(shopName: string, reason: string, site: string): EmailContent {
  return {
    subject: "About your removal request",
    preheader: "We haven’t deleted your account yet.",
    heading: "We couldn’t complete your removal request",
    blocks: [
      { type: "p", text: `We haven’t deleted ${shopName} or your account.` },
      { type: "facts", rows: [["Reason", reason]] },
      { type: "button", label: "Contact us", url: `${site}/contact` },
    ],
  };
}
