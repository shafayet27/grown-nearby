import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { signOut } from "@/app/auth/actions";
import { getSeller } from "@/lib/seller";

export const metadata: Metadata = { title: "My account – Grown Nearby" };

type SearchParams = Promise<{ welcome?: string }>;

export default function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { welcome } = await searchParams;
  const { userId, email, fullName, shop } = await getSeller();

  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href="/login?next=/account" className="font-semibold text-green-700 underline">sign in</Link>.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      {welcome && (
        <p role="status" className="mb-6 rounded-2xl bg-green-50 p-4 text-green-900">
          <strong>Your email is confirmed.</strong> Welcome to Grown Nearby. Have a look at what’s on offer near you.
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-green-900">My account</h1>
          <p className="text-sm text-green-900/70">
            {fullName ? `Hello, ${fullName}. ` : ""}{email ? `Signed in as ${email}` : ""}
          </p>
        </div>
        <form action={signOut}>
          <button className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-50">Sign out</button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/orders" className="rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">My orders</Link>
        <Link href="/" className="rounded-full border-2 border-green-700 px-6 py-3 font-semibold text-green-700 hover:bg-green-50">Keep shopping</Link>
      </div>

      {shop ? (
        <section className="mt-8 rounded-2xl bg-green-50 p-6">
          <h2 className="text-xl font-bold">{shop.name}</h2>
          <p className="mt-1">Manage your orders, listings and payments.</p>
          <Link href="/dashboard" className="mt-4 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
            Go to shop manager
          </Link>
        </section>
      ) : (
        <section className="mt-8 rounded-2xl bg-green-50 p-6">
          <h2 className="text-xl font-bold">Want to sell your food?</h2>
          <p className="mt-1">Open a shop in a few minutes and start selling to people in Birmingham.</p>
          <Link href="/sell/setup" className="mt-4 inline-block rounded-full border-2 border-green-700 px-6 py-3 font-semibold text-green-700 hover:bg-green-100">
            Open my shop
          </Link>
        </section>
      )}
    </main>
  );
}
