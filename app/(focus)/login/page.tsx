import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Sign in – Grown Nearby" };

export default function LoginPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="page" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
