import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { aboutDoc } from "@/lib/legal/about";

export const metadata: Metadata = { title: "Our story – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={aboutDoc(business)} />;
}
