import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/auth/server";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password – Grown Nearby" };

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <ResetContent />
    </Suspense>
  );
}

async function ResetContent() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return (
      <main className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-3xl font-extrabold text-green-900">This link has expired</h1>
        <p className="mt-2">Reset links work once and only for a short time.</p>
        <Link href="/forgot-password" className="mt-6 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
          Get a new link
        </Link>
      </main>
    );
  }
  return <ResetPasswordForm />;
}
