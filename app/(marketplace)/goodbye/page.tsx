import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account deleted – Grown Nearby" };

export default function GoodbyePage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-semibold text-green-900">Your account has been deleted</h1>
      <p className="mt-3 text-green-900/80">Thank you for being part of Grown Nearby. You’re welcome back any time.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">Back to the home page</Link>
    </main>
  );
}
