import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import DeleteAccountForm from "@/components/DeleteAccountForm";
import RemovalRequestForm, { WithdrawRemoval } from "@/components/RemovalRequestForm";
import PageSkeleton from "@/components/PageSkeleton";
import { getSeller } from "@/lib/seller";
import { formatDate } from "@/lib/orders";

export const metadata: Metadata = { title: "Delete my account – Grown Nearby" };

export default function DeleteAccountPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="form" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const { supabase, userId, email, fullName, shop } = await getSeller();

  const wrap = "mx-auto max-w-xl px-4 py-8 sm:py-12";
  const title = "font-display text-3xl font-semibold text-green-900";

  const { data: status } = shop ? await supabase.from("shops").select("closed_at").eq("id", shop.id).maybeSingle() : { data: null };

  // Buyers: delete straight away
  if (!userId || !shop || status?.closed_at) {
    return (
      <main className={wrap}>
        <h1 className={title}>Delete your account</h1>
        <h2 className="mt-6 font-bold">What we delete</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Your sign-in, so you can’t get back in</li>
          <li>Your favourites, and the phone number, address and notes on your past orders</li>
        </ul>
        <h2 className="mt-5 font-bold">What we keep</h2>
        <p className="mt-2">Order and payment records, because tax rules require it.</p>
        <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Any orders you haven’t paid for are cancelled. If you have a paid order in progress, you’ll need to wait until it’s finished.
        </p>
        <DeleteAccountForm />
      </main>
    );
  }

  const { data: request } = await supabase
    .from("seller_removal_requests")
    .select("id,created_at")
    .eq("shop_id", shop.id)
    .eq("status", "pending")
    .maybeSingle();

  if (request) {
    return (
      <main className={wrap}>
        <h1 className={title}>Removal requested</h1>
        <p className="mt-4">
          We received your request on {formatDate(request.created_at)}. Your shop is paused, so no one can place new orders.
          We’ll complete it within one month, usually much sooner.
        </p>
        <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Please finish any open orders in your shop manager. We can’t delete your account while orders, refunds or payouts are outstanding.
        </p>
        <WithdrawRemoval id={request.id} />
      </main>
    );
  }

  const [{ data: priv }, { data: contact }] = await Promise.all([
    supabase.from("shop_private").select("address,postcode").eq("shop_id", shop.id).maybeSingle(),
    supabase.from("shop_contact").select("phone").eq("shop_id", shop.id).maybeSingle(),
  ]);

  return (
    <main className={wrap}>
      <h1 className={title}>Request shop and account removal</h1>
      <ol className="mt-5 list-decimal space-y-2 pl-5">
        <li>Send this request. Your shop pauses straight away, so no new orders come in.</li>
        <li>Finish any open orders.</li>
        <li>Our team checks the request and deletes your shop and account, within one month.</li>
      </ol>
      <p className="mt-4 text-sm text-green-900/80">
        We delete your sign-in, listings, photos, delivery options and contact number. We keep order and payment records, and your name,
        shop name, address and this request, because the law may require it.
      </p>
      <RemovalRequestForm
        defaults={{
          fullName: fullName ?? "",
          address: priv ? `${priv.address}, ${priv.postcode}` : "",
          email: email ?? "",
          phone: contact?.phone ?? "",
        }}
      />
    </main>
  );
}
