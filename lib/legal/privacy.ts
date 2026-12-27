import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function privacyDoc(b: Business): LegalDoc {
  return {
    title: "Privacy policy",
    intro:
      "This policy explains what personal information Grown Nearby collects, why, who we share it with, and your rights. We follow UK data protection law (the UK GDPR and the Data Protection Act 2018).",
    sections: [
      {
        id: "who",
        title: "Who is responsible for your information",
        body: [
          `Grown Nearby is a trading name of ${b.ownerName}, a sole trader, and is the controller of your personal information. You can contact us at ${b.email} or by post at ${b.address}.`,
        ],
      },
      {
        id: "what",
        title: "What we collect",
        body: [
          "The information we collect depends on how you use the site:",
          {
            list: [
              "Account details: your name, email address and password (stored securely, never as plain text).",
              "Orders: what you ordered, your phone number, delivery address if any, and any note you give the seller.",
              "If you sell: your shop name and description, your address and postcode (your full address is kept private and buyers only see a general area like B14), your listings and photos, and the information needed to pay you.",
              "Payment details: card payments are handled by Stripe. We never see or store your full card number. Sellers give identity and bank details directly to Stripe.",
              "Technical information: our hosting and database providers may record things like your IP address and the pages you visit, to keep the site working and secure.",
              "Messages you send us, for example when you ask for help.",
            ],
          },
        ],
      },
      {
        id: "why",
        title: "Why we use it, and our legal reasons",
        body: [
          {
            list: [
              "To create your account, process orders and payments, and run the marketplace. Our legal reason is that this is needed for the contract with you.",
              "To keep the site secure, prevent fraud and misuse, and fix problems. Our legal reason is our legitimate interest in running a safe service.",
              "To keep tax and accounting records, and to report seller details to HMRC as UK law requires. Our legal reason is a legal obligation.",
              "To answer your questions and deal with complaints. Our legal reasons are the contract with you and our legitimate interests.",
            ],
          },
          "We do not sell your information, and we do not currently send marketing emails. If that changes, we will ask for your consent first.",
        ],
      },
      {
        id: "sharing",
        title: "Who we share it with",
        body: [
          {
            list: [
              "Sellers: when you order, the seller receives your name, phone number and, for delivery, your address, so they can prepare and deliver your order. Sellers must use this only for that order.",
              "Stripe: takes payments and pays sellers. Stripe is responsible for the payment information it collects, under its own privacy policy.",
              "Supabase and Vercel: provide our database, sign-in and hosting. They handle information for us under contract.",
              "HMRC and other authorities, where the law requires it. Local authorities and the Food Standards Agency, if there is a food safety concern.",
              "Professional advisers such as accountants and lawyers, under confidentiality.",
            ],
          },
          `Our database is hosted in: ${b.hostingRegion}. Some of our providers are based in, or may process information in, other countries including the United States. Where that happens, we rely on safeguards the law accepts, such as approved contract terms or an adequacy arrangement.`,
        ],
      },
      {
        id: "keeping",
        title: "How long we keep it",
        body: [
          "We keep account information while your account is open. You can delete your account yourself from your account page; sellers send a removal request from their shop settings, which we complete within one month. We then delete or anonymise what we do not need to keep.",
          "We keep the following for seven years, for tax, legal reporting and dealing with disputes:",
          {
            list: [
              "Order and payment records, including the buyer’s name, phone number, delivery address and note. If you delete your account, we remove these contact details from your past purchases straight away.",
              "For sellers who have left: the shop name, the seller’s name and address, and the removal request with the contact details given in it.",
            ],
          },
          "The seven years run from the date of the order, the date the account was closed or the date a request was decided. We clear expired personal details at least once a year. Copies can remain in backups for a short time after deletion. Information we pass to sellers is theirs to look after under our Seller terms.",
        ],
      },
      {
        id: "rights",
        title: "Your rights",
        body: [
          "You have the right to ask us for a copy of your information, to correct it, to delete it, to restrict or object to how we use it, and to receive it in a portable form. Some of these rights have exceptions, for example where we must keep records by law.",
          `To use any of them, email ${b.email}. We aim to reply within one month.`,
          "If you are unhappy with how we handle your information, you can complain to the Information Commissioner’s Office at ico.org.uk or on 0303 123 1113. We would appreciate the chance to put things right first.",
        ],
      },
      {
        id: "security",
        title: "Keeping it safe",
        body: [
          "We use reputable providers, encrypted connections, and access controls so that sellers only see the orders that are theirs. No system is perfectly secure, so please use a strong, unique password.",
        ],
      },
      {
        id: "children",
        title: "Children",
        body: ["Grown Nearby is for people aged 18 and over. We do not knowingly collect information from children."],
      },
      {
        id: "changes",
        title: "Changes",
        body: ["We may update this policy. The date at the top shows when it last changed. If a change matters, we will tell you."],
      },
    ],
  };
}
