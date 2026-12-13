export type DeliveryOption = {
  id: number;
  method: "collection" | "seller_delivery" | "courier";
  fee_pence: number;
  courier: "evri" | "dpd" | null;
  notes: string | null;
};

// Main categories. Organic is a verified claim; the others are chosen by the seller.
export const mainCategories = [
  { slug: "organic", label: "Organic", help: "" },
  { slug: "local_farmers", label: "Local farmers", help: "From a farm or smallholding." },
  { slug: "home_grown", label: "Home grown", help: "Grown at home, in a garden or on an allotment." },
  { slug: "our_own", label: "Our own product", help: "" },
  { slug: "home_cook", label: "Home Cook", help: "Cooked or baked at home." },
];

// What a seller can choose (Organic is verified separately, and "Our own product" is for the team)
export const sellerSources = mainCategories.filter((m) => ["local_farmers", "home_grown", "home_cook"].includes(m.slug));

export function sourceLabel(slug: string) {
  return mainCategories.find((m) => m.slug === slug)?.label ?? "";
}

// Product categories, in groups (the groups are only used for tidy menus)
export const categoryGroups = [
  {
    title: "Farm and fresh",
    items: ["Eggs", "Poultry", "Meat", "Vegetables", "Microgreens", "Fruits", "Milk & Dairy products"],
  },
  { title: "Pantry and baking", items: ["Honey & Preserves", "Bakery", "Cakes", "Desserts"] },
  {
    title: "Home-cooked meals",
    items: [
      "Indian", "Thai", "Chinese", "Japanese", "African/Caribbean", "British/European",
      "Vietnamese", "World Food", "Meal Prep", "Large Parties",
    ],
  },
];

export const categories = categoryGroups.flatMap((g) => g.items);

// Shown as a reminder on the listing form. The database makes the real decision (courier_allowed).
export const noCourierCategories = [
  "Indian", "Thai", "Chinese", "Japanese", "African/Caribbean", "British/European", "Vietnamese", "World Food",
  "Meal Prep", "Large Parties", "Cakes", "Desserts", "Bakery", "Meat", "Poultry", "Eggs", "Milk & Dairy products",
];

export const meatTypes = ["Beef", "Pork", "Lamb", "Goat", "Venison"];

// Categories where UK law adds extra rules for sellers (shown as a reminder on the listing form)
export const extraRuleCategories = ["Meat", "Poultry", "Eggs", "Milk & Dairy products"];

export const categoryEmoji: Record<string, string> = {
  Eggs: "🥚",
  Poultry: "🍗",
  Meat: "🥩",
  Vegetables: "🥕",
  Microgreens: "🌱",
  Fruits: "🍎",
  "Milk & Dairy products": "🥛",
  "Honey & Preserves": "🍯",
  Bakery: "🍞",
  Cakes: "🎂",
  Desserts: "🍮",
  Indian: "🍛",
  Thai: "🥘",
  Chinese: "🥡",
  Japanese: "🍣",
  "African/Caribbean": "🍲",
  "British/European": "🥧",
  Vietnamese: "🍜",
  "World Food": "🌍",
  "Meal Prep": "🍱",
  "Large Parties": "🎉",
};

export function pounds(pence: number) {
  return `£${(pence / 100).toFixed(2)}`;
}

// Perishable items can never be sent by courier.
export function availableOptions(options: DeliveryOption[], noCourier: boolean) {
  return options.filter((o) => !(noCourier && o.method === "courier"));
}

export function describeOption(o: DeliveryOption) {
  const fee = o.fee_pence === 0 ? "Free" : pounds(o.fee_pence);
  if (o.method === "collection") return { title: "Collection", fee };
  if (o.method === "seller_delivery") return { title: "Delivered by the seller", fee };
  const name = o.courier === "dpd" ? "DPD" : "Evri";
  return { title: `Courier (${name})`, fee };
}

// Short labels shown on listing cards
export function deliveryLabels(options: { method: string }[], noCourier: boolean) {
  const has = (m: string) => options.some((o) => o.method === m);
  const out: string[] = [];
  if (has("collection")) out.push("Collection");
  if (has("seller_delivery")) out.push("Local delivery");
  if (has("courier") && !noCourier) out.push("Courier");
  return out;
}

// Fields needed to draw a listing card (used by the home page and "more from this shop")
export const CARD_SELECT =
  "id,title,category,price_pence,unit,is_organic,organic_verified,is_perishable,courier_allowed," +
  "shops(name,delivery_options(method)),listing_images(url,position)";
