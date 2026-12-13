import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function aboutDoc(b: Business): LegalDoc {
  return {
    title: "Our story",
    intro: `${b.tradingName} is a marketplace for food grown, farmed and cooked close to home.`,
    sections: [
      {
        id: "what",
        title: "What we do",
        body: [
          "Birmingham is full of people who grow great vegetables on allotments, keep hens, make honey, bake bread, and cook food for their neighbours. We bring them together with people who want to buy food made nearby, and who like knowing where it came from.",
          "Sellers set their own prices, choose when and how they hand over their food, and keep control of their shop. Buyers get fresh food from people close by.",
        ],
      },
      {
        id: "stand-for",
        title: "What we stand for",
        body: [
          {
            list: [
              "We support independent farmers, producers and enthusiasts.",
              "We are big on organic.",
              "We ensure our partners are our main priority.",
            ],
          },
        ],
      },
      {
        id: "how",
        title: "How we keep it trustworthy",
        body: [
          {
            list: [
              "We check every listing before it appears, including organic claims.",
              "Sellers show the allergens in everything they sell.",
              "Your payment is held securely and only goes to the seller once your order is complete.",
              "Sellers keep their home address private.",
            ],
          },
          { links: [{ label: "Food safety and allergens", href: "/food-safety" }, { label: "How it works", href: "/help" }] },
        ],
      },
      {
        id: "where",
        title: "Where we are",
        body: ["We are open in Birmingham, and plan to grow to other cities once we have got it right here."],
      },
    ],
  };
}
