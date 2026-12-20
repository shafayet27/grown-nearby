// Your business details, used on every legal page. Fill in the [BRACKETED] ones once,
// and the whole site updates. Pages show a "Draft" notice until nothing is in brackets.
export const business = {
  tradingName: "Grown Nearby", // change this if you choose a different name
  ownerName: "[YOUR FULL NAME]",
  address: "[YOUR BUSINESS ADDRESS, INCLUDING POSTCODE]",
  email: "[YOUR SUPPORT EMAIL ADDRESS]",
  hostingRegion: "[WHERE YOUR SUPABASE DATABASE IS HOSTED, for example London]",
  lastUpdated: "20 December 2026",
  version: "2026-12-20", // saved with each sign-up, so we know which terms were accepted
};

export type Business = typeof business;

// Which details still need filling in?
export function unfilledFields(): string[] {
  return Object.entries(business)
    .filter(([, v]) => typeof v === "string" && v.startsWith("["))
    .map(([k]) => k);
}
