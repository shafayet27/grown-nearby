import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { cookiesDoc } from "@/lib/legal/cookies";

export const metadata: Metadata = { title: "Cookies – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={cookiesDoc(business)} />;
}
