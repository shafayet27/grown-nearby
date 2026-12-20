// Seller contact numbers. Kept in a private table: a buyer only sees a seller's number
// on their own paid order (the database checks this, see supabase/stage11.sql).

// Returns the tidied number, or null if it doesn't look like a phone number.
export function tidyPhone(input: string): string | null {
  const value = input.trim();
  const digits = value.replace(/[^\d]/g, "");
  if (value.length > 20 || digits.length < 10 || digits.length > 15) return null;
  if (!/^[\d\s+()-]+$/.test(value)) return null;
  return value;
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
