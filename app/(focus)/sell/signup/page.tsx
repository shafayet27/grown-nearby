import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Create a seller account – Grown Nearby" };

export default function SellerSignupPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="page" />}>
      <AuthForm mode="seller" />
    </Suspense>
  );
}
