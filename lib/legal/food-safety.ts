import type { Business } from "@/lib/business";
import type { LegalDoc } from "./types";

export function foodSafetyDoc(b: Business): LegalDoc {
  return {
    title: "Food safety and allergens",
    intro:
      "Everyone who sells food on Grown Nearby is an independent food business and is responsible for the safety and labelling of what they sell. Here is what that means for you, whether you are buying or selling.",
    sections: [
      {
        id: "buyers-allergies",
        title: "If you have an allergy or intolerance",
        body: [
          "Every listing shows which of the 14 main allergens it contains, or says none of them. The 14 are celery, cereals containing gluten, crustaceans, eggs, fish, lupin, milk, molluscs, mustard, peanuts, sesame, soybeans, sulphur dioxide and sulphites, and tree nuts.",
          {
            list: [
              "Always read the allergen information before you order.",
              "If you are not sure, ask the seller before you order. You can use the note box at checkout, but if it is serious, contact them first.",
              "Many of our sellers cook and bake at home, in kitchens that also handle other foods. Cross-contamination is possible, so “may contain” information matters.",
              "Sellers must give you allergen information again when the food is handed over or delivered. Check it before you eat.",
            ],
          },
          "We do not check what sellers tell us, and we cannot guarantee that any food is free from an allergen. If you are in any doubt, do not eat it.",
        ],
      },
      {
        id: "buyers-storing",
        title: "Looking after your food",
        body: [
          "Fresh food needs to be kept cool. Please collect it at the agreed time, or be available when it is delivered, and get it into the fridge promptly. Follow any storage and reheating advice from the seller, and use fresh food by the date they give.",
        ],
      },
      {
        id: "sellers-registration",
        title: "For sellers: registration and approval",
        body: [
          "You must be registered as a food business with your local authority before you sell, and you should do this at least 28 days before you start trading. It is free. Selling food online or from home counts.",
          "Meat, poultry, eggs, dairy and some other foods can have extra requirements on top of registration, such as approval of premises or specific labelling. You must check what applies to you with your local council. If you are not allowed to sell something, you must not list it.",
        ],
      },
      {
        id: "sellers-allergens",
        title: "For sellers: allergen information",
        body: [
          "For food sold online, the law requires allergen information at two points: before the buyer completes the order, and again when the food is delivered or handed over.",
          {
            list: [
              "On Grown Nearby, you give the allergens for each listing when you create it. You must keep this accurate. Changing it sends the listing for review again.",
              "When you hand over or deliver the food, give the allergen information again, for example on the label or in a note in the bag.",
              "Pre-packed food needs a full ingredients list on the packaging, with the allergens emphasised.",
            ],
          },
        ],
      },
      {
        id: "sellers-hygiene",
        title: "For sellers: hygiene, temperature and delivery",
        body: [
          {
            list: [
              "Prepare food hygienically, wash your hands, and keep raw and ready-to-eat food apart.",
              "Keep chilled food cold and hot food hot, including when you deliver it in your own vehicle.",
              "Package food so it arrives safely, and use separate containers where cross-contamination is a risk.",
              "Keep records so you can trace where ingredients came from and who you sold to.",
              "If there is a problem, such as a recall or a reported illness, tell your buyers, tell us, and follow the instructions of your local council and the Food Standards Agency.",
            ],
          },
          "Courier delivery is only for items that keep without refrigeration, like honey and jam. Fresh and home-cooked food, meat, poultry, eggs and dairy are never sent by courier.",
        ],
      },
      {
        id: "concerns",
        title: "Reporting a concern",
        body: [
          `If you have a food safety concern about something bought through Grown Nearby, email ${b.email} with your order number. You can also report it to your local council’s environmental health team or the Food Standards Agency.`,
          { links: [{ label: "Seller terms", href: "/seller-terms" }, { label: "Refunds and cancellations", href: "/refunds" }] },
        ],
      },
    ],
  };
}
