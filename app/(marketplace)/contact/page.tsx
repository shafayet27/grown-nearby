import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { contactDoc } from "@/lib/legal/contact";

export const metadata: Metadata = { title: "Contact us – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={contactDoc(business)} />;
}
