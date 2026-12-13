import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { termsDoc } from "@/lib/legal/terms";

export const metadata: Metadata = { title: "Terms of use – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={termsDoc(business)} />;
}
