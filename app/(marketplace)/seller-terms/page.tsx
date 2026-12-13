import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { sellerTermsDoc } from "@/lib/legal/seller-terms";

export const metadata: Metadata = { title: "Seller terms – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={sellerTermsDoc(business)} />;
}
