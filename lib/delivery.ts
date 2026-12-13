export type DeliveryInput = { method: string; fee_pence: number; courier?: string; notes: string };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

// "2.50" -> 250. Returns NaN for anything silly.
function pence(fd: FormData, key: string) {
  const n = Math.round(parseFloat(text(fd, key) || "0") * 100);
  return Number.isFinite(n) && n >= 0 && n <= 5000 ? n : NaN;
}

// Reads the collection / own delivery / courier fields of a form
export function parseDeliveryOptions(fd: FormData): { error: string } | { options: DeliveryInput[] } {
  const options: DeliveryInput[] = [];

  if (fd.get("collection")) {
    options.push({ method: "collection", fee_pence: 0, notes: text(fd, "collection_notes").slice(0, 200) });
  }
  if (fd.get("delivery")) {
    const fee = pence(fd, "delivery_fee");
    if (Number.isNaN(fee)) return { error: "Please enter a delivery charge between £0 and £50." };
    options.push({ method: "seller_delivery", fee_pence: fee, notes: text(fd, "delivery_notes").slice(0, 200) });
  }
  if (fd.get("courier")) {
    const provider = text(fd, "courier_provider");
    if (provider !== "evri" && provider !== "dpd") return { error: "Please choose Evri or DPD." };
    const fee = pence(fd, "courier_fee");
    if (Number.isNaN(fee)) return { error: "Please enter a postage charge between £0 and £50." };
    options.push({ method: "courier", fee_pence: fee, courier: provider, notes: text(fd, "courier_notes").slice(0, 200) });
  }

  if (options.length === 0) return { error: "Choose at least one way for buyers to get your food." };
  return { options };
}
