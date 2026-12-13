import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { privacyDoc } from "@/lib/legal/privacy";

export const metadata: Metadata = { title: "Privacy policy – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={privacyDoc(business)} />;
}
