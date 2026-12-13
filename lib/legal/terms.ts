import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function termsDoc(b: Business): LegalDoc {
  return {
    title: "Terms of use",
    intro:
      "These terms explain how Grown Nearby works and what you can expect when you use it to buy food. Please read them together with our Refunds and cancellations policy, our Food safety and allergens page, and our Privacy policy.",
    sections: [
      {
        id: "who-we-are",
        title: "Who we are",
        body: [
          `Grown Nearby is a trading name of ${b.ownerName}, a sole trader. Our address is ${b.address} and our email is ${b.email}.`,
          "In these terms, “we”, “us” and “Grown Nearby” mean that business, and “you” means the person using the site.",
        ],
      },
      {
        id: "how-it-works",
        title: "How Grown Nearby works",
        body: [
          "Grown Nearby is an online marketplace. It connects people in Birmingham who want to buy home-grown, locally farmed and home-cooked food with the sellers who make or grow it.",
          "Sellers are independent food businesses. When you order food, your contract to buy that food is with the seller, not with us. We provide the website, take your payment on the seller’s behalf, and help if something goes wrong. Paying us counts as paying the seller.",
          "Grown Nearby currently serves Birmingham only.",
        ],
      },
      {
        id: "account",
        title: "Your account",
        body: [
          "You must be 18 or over to create an account and place an order. Please give accurate details and keep your password safe. You are responsible for what happens on your account, so tell us straight away if you think someone else has used it.",
        ],
      },
      {
        id: "orders",
        title: "Placing an order",
        body: [
          "When you place an order, we send it to the seller and take your payment. Your order is an offer to buy. A contract between you and the seller is made when the seller confirms your order. We will email or show you the order details, and you can see its progress under My orders.",
          "If the seller declines or cannot fulfil your order, or you cancel before they confirm it, you get a full refund. See our Refunds and cancellations policy.",
          "Before you pay, the checkout shows what you are ordering, the delivery or collection method, any delivery charge, and the total. Pressing the button to place your order means you have to pay for it.",
          { links: [{ label: "Refunds and cancellations", href: "/refunds" }] },
        ],
      },
      {
        id: "prices",
        title: "Prices, delivery charges and payment",
        body: [
          "Sellers set their own prices and any delivery charge. All prices are in pounds sterling. The delivery charge is shown before you pay, so there are no extra fees added afterwards.",
          "Payments are handled by Stripe. We never see or store your full card details.",
        ],
      },
      {
        id: "delivery",
        title: "Collection and delivery",
        body: [
          "Sellers offer collection from them, delivery by themselves, or (only for items that keep without refrigeration, such as honey or jam) a courier such as Evri or DPD. Fresh and home-cooked food, meat, poultry, eggs and dairy are never sent by courier.",
          "We do not deliver anything ourselves. The seller is responsible for delivering your order safely and on time, or for having it ready for you to collect at the agreed time. If you ask for delivery, the address must be in Birmingham, and you must be available to receive the food.",
          "The food becomes your responsibility once you have collected it or it has been delivered to you.",
        ],
      },
      {
        id: "cancelling",
        title: "Cancelling and your right to change your mind",
        body: [
          "You can cancel an order yourself, for a full refund, until the seller confirms it.",
          "The usual 14-day right to cancel an online purchase does not apply to food that is liable to deteriorate or expire rapidly, or to food that is made to your order or personalised. Most of what is sold on Grown Nearby falls into one of these groups. This does not affect your rights if something is wrong with your order.",
        ],
      },
      {
        id: "problems",
        title: "If something is wrong with your order",
        body: [
          "The seller must give you food that is as described, of satisfactory quality, and fit for its purpose. If it is not, please contact the seller first through the details on your order. If you cannot resolve it, or the problem is serious, contact us and we will help, which may include a refund. Please tell us as soon as you can, ideally within 24 hours, because food spoils quickly and we need to check what happened.",
          "These terms do not take away any legal rights you have as a consumer.",
        ],
      },
      {
        id: "allergies",
        title: "Allergies and food safety",
        body: [
          "Sellers must show the allergens in each item before you buy it and give you the information again when the food is delivered. If you have an allergy or intolerance, please read the listing carefully and ask the seller before you order. We do not check what sellers tell us, and we cannot guarantee that any food is free from an allergen.",
          { links: [{ label: "Food safety and allergens", href: "/food-safety" }] },
        ],
      },
      {
        id: "use",
        title: "Using the site",
        body: [
          "Please use Grown Nearby fairly. You must not:",
          {
            list: [
              "give false details or use someone else’s account or payment method without permission",
              "order with no intention of paying, or place orders to harm a seller",
              "arrange to pay a seller outside the site to avoid our commission",
              "post anything unlawful, offensive or misleading, or try to interfere with how the site works",
            ],
          },
          "We may suspend or close an account that breaks these rules.",
        ],
      },
      {
        id: "liability",
        title: "Our responsibility to you",
        body: [
          "Nothing in these terms limits or excludes our liability for death or personal injury caused by our negligence, for fraud, or for anything else the law does not allow us to limit, including your statutory rights as a consumer.",
          "Because sellers are independent, we are not responsible for the food they sell or how they prepare, describe or deliver it, although we will help as set out above. Otherwise, we are responsible for loss you suffer that is a foreseeable result of us breaking these terms or being negligent, and we are not responsible for loss that could not reasonably have been foreseen.",
        ],
      },
      {
        id: "privacy",
        title: "Your personal information",
        body: [
          "How we use your information is explained in our Privacy policy. When you place an order, we share your name, phone number and any delivery address with the seller so they can prepare and deliver it.",
          { links: [{ label: "Privacy policy", href: "/privacy" }, { label: "Cookies", href: "/cookies" }] },
        ],
      },
      {
        id: "changes",
        title: "Changes",
        body: [
          "We may update the site and these terms, for example to reflect changes in the law or how Grown Nearby works. The terms that apply to an order are the ones in force when you place it.",
        ],
      },
      {
        id: "law",
        title: "Complaints and the law",
        body: [
          `If you are unhappy with anything, please contact us at ${b.email} and we will try to put it right.`,
          "These terms are governed by the law of England and Wales, and the courts of England and Wales can decide any dispute. If you live in Scotland or Northern Ireland, you can also bring a claim in the courts where you live.",
        ],
      },
    ],
  };
}
