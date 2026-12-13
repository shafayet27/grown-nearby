import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function refundsDoc(b: Business): LegalDoc {
  return {
    title: "Refunds and cancellations",
    intro:
      "Here is what happens if you want to cancel an order, or if something is wrong with it. This policy does not take away any of your legal rights.",
    sections: [
      {
        id: "summary",
        title: "In short",
        body: [
          {
            list: [
              "You can cancel an order yourself, for a full refund, until the seller confirms it.",
              "If the seller declines or cancels your order, you get a full refund.",
              "If something is wrong with your food, contact the seller, and then us if it is not sorted out. We will help.",
            ],
          },
        ],
      },
      {
        id: "before",
        title: "Cancelling before the seller confirms",
        body: [
          "Go to My orders and choose Cancel. If the seller has not yet confirmed the order, it is cancelled and you are refunded in full, including any delivery charge.",
        ],
      },
      {
        id: "seller-cancels",
        title: "If the seller cancels or declines",
        body: [
          "Sellers can decline an order, or cancel it if they cannot fulfil it. You are refunded in full, including delivery. If this happens after you have paid, you do not need to do anything.",
        ],
      },
      {
        id: "after",
        title: "After the seller has confirmed",
        body: [
          "Once the seller has confirmed your order, they have started preparing it, so you cannot cancel it in the app. If you need to change or cancel, contact the seller straight away through the details on your order. Many sellers will help if they can. We can also step in.",
        ],
      },
      {
        id: "cooling-off",
        title: "The 14-day right to cancel",
        body: [
          "For most things you buy online, UK law gives you 14 days to change your mind. This right does not apply to food that is liable to deteriorate or expire rapidly, or to food that is made to your order or personalised. Almost everything sold on Grown Nearby falls into one of those groups, so you cannot return fresh or made-to-order food just because you changed your mind, once the seller has confirmed it.",
          "This does not affect your rights if the food is not as described, is not of satisfactory quality, or does not arrive.",
        ],
      },
      {
        id: "problem",
        title: "If something is wrong",
        body: [
          "If your food is not as described, is damaged, is spoilt, is the wrong item, is missing, or never arrived:",
          {
            list: [
              "Tell the seller first, using the details on your order. Please do it as soon as you notice, ideally within 24 hours, and take a photo if it helps.",
              `If you cannot sort it out, or the problem is serious, email ${b.email} with your order number and what went wrong. We will look into it with you and the seller.`,
              "Depending on what happened, you may get a replacement, a partial refund, or a full refund.",
            ],
          },
          "If you think food has made you ill, or contains something it should not, please do not eat it, keep any packaging, and tell the seller and us straight away. You can also report it to your local council’s environmental health team or the Food Standards Agency.",
        ],
      },
      {
        id: "paid",
        title: "How refunds are paid",
        body: [
          "Refunds go back to the card you paid with. We start the refund straight away, but it can take around 5 to 10 working days to show on your statement, depending on your bank.",
          "If you paid for several sellers in one checkout, each seller’s order is refunded separately.",
        ],
      },
      {
        id: "contact",
        title: "Contact us",
        body: [
          `Email ${b.email}. Please include your order number.`,
          { links: [{ label: "Terms of use", href: "/terms" }, { label: "Help centre", href: "/help" }] },
        ],
      },
    ],
  };
}
