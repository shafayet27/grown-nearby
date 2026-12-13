import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { business } from "@/lib/business";
import { foodSafetyDoc } from "@/lib/legal/food-safety";

export const metadata: Metadata = { title: "Food safety and allergens – Grown Nearby" };

export default function Page() {
  return <LegalPage doc={foodSafetyDoc(business)} />;
}
