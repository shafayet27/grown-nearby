import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function cookiesDoc(b: Business): LegalDoc {
  return {
    title: "Cookies and local storage",
    intro:
      "Grown Nearby only uses the small files and browser storage it needs to work. We do not use advertising or tracking cookies.",
    sections: [
      {
        id: "what-we-use",
        title: "What we use",
        body: [
          {
            list: [
              "Sign-in cookies: set by our sign-in provider so you stay signed in and we know it is you. Without them you could not use your account.",
              "Your basket: your basket is saved in your browser’s local storage, on your own device, so it is still there when you come back. It holds only which items you added and how many.",
            ],
          },
          "These are “strictly necessary”: the site cannot work properly without them. That is why we do not show a cookie banner asking for consent.",
        ],
      },
      {
        id: "stripe",
        title: "Paying with Stripe",
        body: [
          "When you pay, you are taken to a page run by Stripe. Stripe sets its own cookies there, mainly to prevent fraud and take your payment securely. They are covered by Stripe’s own cookie and privacy policies.",
        ],
      },
      {
        id: "future",
        title: "If this changes",
        body: [
          "If we ever add analytics or advertising cookies, we will ask for your permission first, and we will update this page.",
          `You can delete or block cookies in your browser settings, though you will not be able to stay signed in. If you have any questions, email ${b.email}.`,
          { links: [{ label: "Privacy policy", href: "/privacy" }] },
        ],
      },
    ],
  };
}
