import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { signOut } from "@/app/auth/actions";
import { getSeller } from "@/lib/seller";
import type { DeliveryOption } from "@/lib/shop";
import ShopProfileForm from "@/components/ShopProfileForm";
import AddressForm from "@/components/AddressForm";
import ContactForm from "@/components/ContactForm";
import DeliveryForm from "@/components/DeliveryForm";
import PageSkeleton from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "Settings – Grown Nearby" };

export default function SettingsPage() {
  return (
    <Suspense
      fallback={<PageSkeleton variant="page" />}
    >
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  const { supabase, shop, email } = await getSeller();

  if (!shop) {
    return (
      <main className="px-4 py-10">
        <p>Open a shop first. <Link href="/sell/setup" className="font-semibold text-green-700 underline">Open my shop</Link></p>
      </main>
    );
  }

  const { data: options } = await supabase
    .from("delivery_options")
    .select("id,method,fee_pence,courier,notes")
    .eq("shop_id", shop.id);
  const { data: priv } = await supabase.from("shop_private").select("address,postcode").eq("shop_id", shop.id).maybeSingle();

  const { data: contact } = await supabase.from("shop_contact").select("phone").eq("shop_id", shop.id).maybeSingle();

  const card = "rounded-2xl border border-green-100 p-5";

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Settings</h1>

      <div className="mt-6 space-y-6">
        <section className={card}>
          <h2 className="text-lg font-bold">Shop profile</h2>
          <p className="text-sm text-green-900/70">This is what buyers see on your shop page.</p>
          <ShopProfileForm name={shop.name} description={shop.description ?? ""} />
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">Delivery and collection</h2>
          <p className="text-sm text-green-900/70">Choose how buyers get their food, and what you charge for delivery.</p>
          <DeliveryForm options={(options ?? []) as DeliveryOption[]} />
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">Contact number</h2>
          <p className="text-sm text-green-900/70">Buyers see this on their order once they’ve paid, so they can reach you about collection or delivery. It isn’t shown on your shop page.</p>
          <ContactForm phone={contact?.phone ?? ""} />
        </section>

        {priv && (
          <section className={card}>
            <h2 className="text-lg font-bold">Your private address</h2>
            <p className="mt-1 break-words">{priv.address}, {priv.postcode}</p>
            <p className="mt-1 text-sm text-green-900/70">Only you can see this. Buyers see just “Birmingham {shop.area}”.</p>
            <details className="mt-4">
              <summary className="cursor-pointer font-semibold text-green-700 underline">Edit address</summary>
              <AddressForm defaultAddress={priv.address.replace(/,\s*Birmingham$/i, "")} defaultPostcode={priv.postcode} />
            </details>
          </section>
        )}

        <section className={card}>
          <h2 className="text-lg font-bold">Your account</h2>
          {email && <p className="mt-1">Signed in as {email}</p>}
          <p className="mt-1 text-sm">
            <Link href="/account/delete" className="font-semibold text-red-700 underline">Request shop and account removal</Link>
          </p>
          <form action={signOut} className="mt-3">
            <button className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-50">Sign out</button>
          </form>
        </section>
      </div>
    </main>
  );
}
