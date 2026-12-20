import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import { reinstateShop, suspendShop } from "@/app/admin/actions";
import ModerationForm from "@/components/ModerationForm";

export const metadata: Metadata = { title: "Sellers – Admin – Grown Nearby" };

export default function AdminSellersPage() {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-10">
          <p className="text-green-900/70">Loading sellers…</p>
        </main>
      }
    >
      <SellersContent />
    </Suspense>
  );
}

type Shop = { id: string; owner_id: string | null; name: string; area: string; created_at: string; suspended_at: string | null };
type Moderation = { shop_id: string; reason: string };
type ListingRow = { shop_id: string; status: string; active: boolean };
type OrderRow = { shop_id: string; status: string; payment_status: string; total_pence: number };
type PayoutRow = { shop_id: string; payouts_enabled: boolean; stripe_account_id: string | null };

async function SellersContent() {
  await connection();
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return <main className="px-4 py-10"><p>No access.</p></main>;

  const { data: shopData } = await supabase
    .from("shops")
    .select("id,owner_id,name,area,created_at,suspended_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const shops = (shopData ?? []) as Shop[];

  const { data: listingData } = await supabase.from("listings").select("shop_id,status,active").limit(2000);
  const listings = (listingData ?? []) as ListingRow[];
  const { data: orderData } = await supabase.from("orders").select("shop_id,status,payment_status,total_pence").limit(2000);
  const orders = (orderData ?? []) as OrderRow[];
  const { data: payoutData } = await supabase.from("shop_payouts").select("shop_id,payouts_enabled,stripe_account_id");
  const payouts = (payoutData ?? []) as PayoutRow[];
  const { data: modData } = await supabase.from("shop_moderation").select("shop_id,reason");
  const reasons = new Map(((modData ?? []) as Moderation[]).map((m) => [m.shop_id, m.reason]));

  // Seller email addresses are only available to the server, so we look them up here
  const admin = createAdminClient();
  const emails = new Map<string, string>();
  await Promise.all(
    shops
      .filter((s) => s.owner_id)
      .map(async (s) => {
        try {
          const { data } = await admin.auth.admin.getUserById(s.owner_id!);
          if (data.user?.email) emails.set(s.id, data.user.email);
        } catch {
          // leave blank
        }
      })
  );

  return (
    <main className="px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-green-900 sm:text-3xl">Sellers</h1>
      <p className="mt-1 text-green-900/70">{shops.length} shop{shops.length === 1 ? "" : "s"}.</p>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-green-100">
        <table className="w-full min-w-[60rem] text-left text-sm">
          <thead className="bg-green-50 text-green-900">
            <tr>
              <th className="px-3 py-3 font-semibold">Shop</th>
              <th className="px-3 py-3 font-semibold">Contact</th>
              <th className="px-3 py-3 font-semibold">Joined</th>
              <th className="px-3 py-3 text-right font-semibold">Live / waiting</th>
              <th className="px-3 py-3 text-right font-semibold">Orders</th>
              <th className="px-3 py-3 text-right font-semibold">Sales</th>
              <th className="px-3 py-3 font-semibold">Payouts</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-green-100">
            {shops.map((s) => {
              const ls = listings.filter((l) => l.shop_id === s.id);
              const live = ls.filter((l) => l.status === "approved" && l.active).length;
              const waiting = ls.filter((l) => l.status === "pending").length;
              const paid = orders.filter((o) => o.shop_id === s.id && o.payment_status === "paid" && o.status !== "cancelled");
              const payout = payouts.find((p) => p.shop_id === s.id);
              return (
                <tr key={s.id}>
                  <td className="px-3 py-3">
                    <Link href={`/shop/${s.id}`} className="font-semibold text-green-700 hover:underline">{s.name}</Link>
                    <span className="block text-xs text-green-900/70">Birmingham {s.area}</span>
                  </td>
                  <td className="px-3 py-3 break-all">{emails.get(s.id) ?? (s.owner_id ? "–" : "Demo shop")}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{formatDate(s.created_at)}</td>
                  <td className="px-3 py-3 text-right">{live} / {waiting}</td>
                  <td className="px-3 py-3 text-right">{paid.length}</td>
                  <td className="px-3 py-3 text-right">{pounds(paid.reduce((sum, o) => sum + o.total_pence, 0))}</td>
                  <td className="px-3 py-3">
                    {payout?.payouts_enabled ? (
                      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Ready</span>
                    ) : payout?.stripe_account_id ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">Unfinished</span>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">Not set up</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {s.suspended_at ? (
                      <>
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">Suspended</span>
                        {reasons.get(s.id) && <span className="mt-1 block max-w-[14rem] break-words text-xs text-green-900/70">{reasons.get(s.id)}</span>}
                      </>
                    ) : (
                      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Active</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {s.owner_id &&
                      (s.suspended_at ? (
                        <ModerationForm action={reinstateShop} id={s.id} label="Reinstate" />
                      ) : (
                        <ModerationForm action={suspendShop} id={s.id} label="Suspend" reasonLabel="Reason (the seller is told this)" danger />
                      ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
