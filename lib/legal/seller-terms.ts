import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function sellerTermsDoc(b: Business): LegalDoc {
  return {
    title: "Seller terms",
    intro:
      "These terms apply when you open a shop and sell food on Grown Nearby. They sit alongside our Terms of use, Refunds and cancellations policy, and Food safety and allergens page. By opening a shop you agree to them.",
    sections: [
      {
        id: "who",
        title: "Who we are and what we do",
        body: [
          `Grown Nearby is a trading name of ${b.ownerName}, a sole trader (${b.address}, ${b.email}).`,
          "We run an online marketplace. You sell to buyers as an independent food business. The contract for each sale is between you and the buyer. We provide the platform, take payment from the buyer on your behalf, take our commission, and pay you the rest.",
        ],
      },
      {
        id: "eligibility",
        title: "Who can sell",
        body: [
          "To sell on Grown Nearby you must:",
          {
            list: [
              "be 18 or over, and be based in Birmingham while we only serve Birmingham",
              "be registered as a food business with your local authority. You must register at least 28 days before you start trading, and registration is free",
              "have any approval or licence needed for what you sell. Meat, poultry, eggs, dairy and some other foods can have extra legal rules, so check with your local council before listing them",
              "sell as a business. Everyone who sells on Grown Nearby is treated as a trader, and buyers have their full consumer rights against you",
            ],
          },
          "You must keep your details up to date, and tell us if your registration or approval ends or changes.",
        ],
      },
      {
        id: "listings",
        title: "Your listings",
        body: [
          "Every listing must be accurate and complete: what the food is, how it is kept, the price, the main allergens, and good photos of the real item. We check listings before they appear, and again when you change key details such as the title, category, allergens or photos. We can reject or remove a listing at any time.",
          "You must not list:",
          {
            list: [
              "alcohol, tobacco or vapes, or medicines and supplements with health claims",
              "raw (unpasteurised) milk, or any food you are not legally allowed to sell",
              "meat, dairy or eggs from premises that are not properly registered or approved",
              "wild mushrooms or foraged food unless you can show it is safe and lawful to sell",
              "anything that is not food, or that you do not have the right to sell",
            ],
          },
          "You can only call something Organic if it is certified, and you must give us the certificate number. We check it before the Organic badge appears. You must not use photos or text that you do not have the right to use.",
        ],
      },
      {
        id: "food-law",
        title: "Food safety, allergens and labelling",
        body: [
          "You are responsible for complying with food law, including the Food Safety Act 1990 and food hygiene rules. In particular:",
          {
            list: [
              "show the allergens (from the 14 main allergens) for every item before the buyer orders, and give the buyer allergen information again when you hand over or deliver the food, for example on the packaging or a note in the bag",
              "label pre-packed food as the law requires, and be careful about cross-contamination and “may contain” information",
              "keep food at safe temperatures, and transport it safely when you deliver",
              "keep records so food can be traced, and tell buyers and us quickly if there is a safety problem or a recall",
            ],
          },
          "We do not check your premises or your food. Our review of a listing is not approval of your food safety, and it does not make us responsible for it.",
          { links: [{ label: "Food safety and allergens", href: "/food-safety" }] },
        ],
      },
      {
        id: "orders",
        title: "Orders, collection and delivery",
        body: [
          "When an order arrives, you can confirm it or decline it. Please respond promptly, because the buyer has paid. If you decline or cancel an order, or cannot fulfil it, the buyer is refunded in full.",
          "You are responsible for making sure each order is ready for collection, or delivered, as agreed. If you deliver yourself, you do it in your own vehicle, at your own risk and cost, and you are responsible for delivering safely, on time, and to the right address. You must have any insurance needed for business use of your vehicle.",
          "You can offer collection, delivery by yourself, or courier. Courier is only allowed for items that keep without refrigeration, such as honey or jam. Fresh and home-cooked food, meat, poultry, eggs and dairy must never be sent by courier. If you use Evri or DPD, you must follow their current rules, and you are responsible for packaging and for anything lost or damaged in the post.",
          "You set your own delivery and postage charges. You keep them in full, and we take no commission on them. The charge must be shown clearly, and you cannot add extra charges after the buyer orders.",
          "Mark orders as confirmed and ready in your shop manager as they happen. For collection and delivery by you, every order has a secret 4-digit handover code that the buyer can see. You must ask the buyer for it when you hand the order over, and enter it to complete the order. You are paid when the order is completed. You must not ask for or accept the code before the buyer has the food, and you must not complete an order you have not handed over. If you do, we may withhold or reclaim payments and suspend your shop. For courier orders you mark the order completed yourself once it has been posted, and you remain responsible for it reaching the buyer.",
          "To leave, send a removal request from your shop settings. Your shop is paused straight away. You must finish or refund any open orders, and we will complete the removal within one month.",
        ],
      },
      {
        id: "fees",
        title: "Our commission and payouts",
        body: [
          "Our fee is a commission on the item price of each order. The current rate is shown in your shop manager under Payments, and each order records the rate it was placed with. We currently cover the card payment processing fees. We will tell you at least 14 days before we change our commission for new orders.",
          "Payouts are made through Stripe. You must set up payouts and accept Stripe’s terms for connected accounts, including its identity checks, before buyers can order from your shop. Stripe, not us, collects and keeps your bank and identity details.",
          "If a buyer is entitled to a refund because of something you did or did not do (for example the food was not as described or was not delivered), we can take the refund from money we owe you, or ask you to repay it. If a payment is reversed by the card issuer (a chargeback), the same applies.",
        ],
      },
      {
        id: "tax",
        title: "Tax and reporting",
        body: [
          "You are responsible for your own taxes, including registering with HMRC and declaring your income, and for VAT if it applies to you.",
          "UK law requires online platforms to collect certain details from sellers and report them to HMRC each year. We may ask you for your name, address, date of birth and tax details, and we may share these with HMRC along with the amounts you earn and the fees we charge you. We may pause payouts if you do not give us what we need.",
        ],
      },
      {
        id: "buyers",
        title: "Buyers’ information",
        body: [
          "When you receive an order, we give you the buyer’s name, phone number and, for delivery, address. You may use this only to fulfil that order and to deal with problems with it. You must keep it secure, not share it, not use it for marketing, and delete it when you no longer need it. You are responsible for following data protection law for the information you receive.",
        ],
      },
      {
        id: "responsibility",
        title: "Insurance and responsibility",
        body: [
          "You are responsible for the food you sell and for any loss or harm it causes. We strongly recommend public liability and product liability insurance, and we may ask you to show it. You must repay us for losses, claims and costs we suffer because of your food, your listings, or your breach of these terms, to the extent allowed by law.",
          "Nothing in these terms limits liability that cannot be limited by law, such as for death or personal injury caused by negligence, or for fraud.",
        ],
      },
      {
        id: "conduct",
        title: "How we expect you to behave",
        body: [
          "You must not:",
          {
            list: [
              "take buyers or payments off the site to avoid our commission",
              "place orders from your own shop, or ask others to, to affect results",
              "post fake or misleading information, or pressure buyers",
              "misuse a buyer’s details or contact them for anything other than their order",
            ],
          },
        ],
      },
      {
        id: "closing",
        title: "Suspending or closing a shop",
        body: [
          "We can hide listings, suspend payouts or close a shop if you break these terms, if there is a food safety concern, or if we have to by law. You can close your shop at any time by telling us, once your open orders are finished. Money you are owed for completed orders will still be paid, less anything you owe us.",
        ],
      },
      {
        id: "changes",
        title: "Changes and the law",
        body: [
          "We may update these terms. If a change affects you, we will tell you before it applies to new orders.",
          "These terms are governed by the law of England and Wales, and the courts of England and Wales can decide any dispute.",
        ],
      },
    ],
  };
}
