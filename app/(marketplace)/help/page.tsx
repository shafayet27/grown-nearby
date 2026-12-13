import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { helpDoc } from "@/lib/legal/help";

export const metadata: Metadata = { title: "Help centre – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={helpDoc(business)} />;
}
