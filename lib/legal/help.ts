import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function helpDoc(b: Business): LegalDoc {
  return {
    title: "Help centre",
    intro: "Answers to the questions we get asked most. If you cannot find what you need, contact us.",
    sections: [
      {
        id: "buying",
        title: "Buying",
        body: [
          "How does ordering work? Find something you like, add it to your basket, and check out. You pay by card, and your order goes to the seller. They confirm it, prepare it, and then you collect it or they deliver it.",
          "Can I order from more than one seller? Yes. Each seller’s items become a separate order, each with its own collection or delivery. You pay once.",
          "Do I need an account? You can fill a basket without one, but you need an account to check out, so you can follow your order.",
          "When am I charged? When you place your order. If the seller declines it, or you cancel before they confirm, you are refunded in full.",
          "Is food from Grown Nearby safe if I have an allergy? Every listing shows its allergens, but sellers are independent and cook in different kitchens. Always read the listing and ask the seller if you are unsure. See our Food safety and allergens page.",
          { links: [{ label: "Food safety and allergens", href: "/food-safety" }, { label: "Refunds and cancellations", href: "/refunds" }] },
        ],
      },
      {
        id: "delivery",
        title: "Delivery and collection",
        body: [
          "Where do you deliver? Grown Nearby is open in Birmingham only for now.",
          "Who delivers my food? The seller does. Each seller offers collection from them, delivery by themselves (in their own car), or both. Some charge a delivery fee, and you see it before you pay.",
          "Can food be posted to me? Only items that keep without refrigeration, such as honey and jam, and only if the seller offers it. Fresh and home-cooked food, meat, poultry, eggs and dairy are never posted.",
          "What if the seller does not turn up? Contact them using the details on your order, and then us if it is not sorted out. We will help.",
        ],
      },
      {
        id: "problems",
        title: "Problems with an order",
        body: [
          "My food is not right. What do I do? Tell the seller first, as soon as you notice, ideally within 24 hours. If that does not fix it, email us with your order number. Our Refunds and cancellations page explains what happens.",
          `How do I contact you? Email ${b.email}.`,
          { links: [{ label: "Contact us", href: "/contact" }] },
        ],
      },
      {
        id: "sellers",
        title: "Selling",
        body: [
          "Who can sell? Anyone in Birmingham who grows, farms, makes or cooks food, as long as they are registered as a food business with their local council (free, and at least 28 days before they start) and have any approval their food needs.",
          "How do I start? Open a shop: create a seller account, name your shop, add your address, choose how buyers get their food, and set up payouts with Stripe. Then add listings. We check each one before it appears.",
          "What does it cost? There is no fee to open a shop. We take a commission on the item price of each order, shown in your shop manager under Payments. Delivery charges are all yours. We currently cover the card payment fees.",
          "When do I get paid? After you mark an order as completed. Payouts go through Stripe to your bank account.",
          "How do delivery charges work? Under Settings in your shop manager you can turn on collection, delivery by yourself, or courier, and set your delivery charge (use 0 for free delivery).",
          "Why was my listing sent back for review? Changing the title, description, category, allergens, whether it keeps, organic details, or photos on a live listing means we check it again.",
          { links: [{ label: "Open a shop", href: "/sell" }, { label: "Seller terms", href: "/seller-terms" }] },
        ],
      },
    ],
  };
}
