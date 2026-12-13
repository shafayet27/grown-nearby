import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function contactDoc(b: Business): LegalDoc {
  return {
    title: "Contact us",
    intro: "We are happy to help with orders, selling on Grown Nearby, or anything else.",
    sections: [
      {
        id: "details",
        title: "Who we are",
        body: [
          `${b.tradingName} is a trading name of ${b.ownerName}, a sole trader.`,
          { list: [`Email: ${b.email}`, `Address: ${b.address}`] },
          "Please include your order number if your message is about an order. We aim to reply within two working days.",
        ],
      },
      {
        id: "problems",
        title: "A problem with an order",
        body: [
          "Contact the seller first, using the details on your order. If that does not sort it out, email us and we will help.",
          { links: [{ label: "Refunds and cancellations", href: "/refunds" }, { label: "Help centre", href: "/help" }] },
        ],
      },
      {
        id: "safety",
        title: "A food safety concern",
        body: [
          "If you think something you bought has made you ill, or contains something it should not, email us straight away with your order number. You can also report it to your local council’s environmental health team or the Food Standards Agency.",
        ],
      },
      {
        id: "selling",
        title: "Selling on Grown Nearby",
        body: [{ links: [{ label: "Open a shop", href: "/sell" }, { label: "Seller terms", href: "/seller-terms" }] }],
      },
    ],
  };
}
