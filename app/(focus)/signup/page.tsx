import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Create an account – Grown Nearby" };

export default function SignupPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="page" />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
