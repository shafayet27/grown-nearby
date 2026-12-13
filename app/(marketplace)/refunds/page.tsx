import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { refundsDoc } from "@/lib/legal/refunds";

export const metadata: Metadata = { title: "Refunds and cancellations – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={refundsDoc(business)} />;
}
