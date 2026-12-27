import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { signOut } from "@/app/auth/actions";
import { getSeller } from "@/lib/seller";
import { ORDER_SELECT, formatDate, statusInfo, type OrderRow } from "@/lib/orders";
import { pounds } from "@/lib/shop";
import ProfileNameForm from "@/components/ProfileNameForm";

export const metadata: Metadata = { title: "My account – Grown Nearby" };

type SearchParams = Promise<{ welcome?: string }>;

export default function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-10">
          <p className="text-green-900/70">Loading…</p>
        </main>
      }
    >
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

const card = "rounded-2xl border border-green-100 bg-white p-5 sm:p-6";

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  const inner = (
    <div className={`h-full rounded-2xl border border-green-100 bg-white p-4 sm:p-5 ${href ? "hover:shadow-md" : ""}`}>
      <p className="text-3xl font-semibold text-green-900 sm:text-4xl font-display">{value}</p>
      <p className="mt-1 text-sm text-green-900/70">{label}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

async function AccountContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { welcome } = await searchParams;
  const { supabase, userId, email, fullName, shop } = await getSeller();

  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href="/login?next=/account" className="font-semibold text-green-700 underline">sign in</Link>.
        </p>
      </main>
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  const since = userData.user?.created_at
    ? new Date(userData.user.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Europe/London" })
    : null;

  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("buyer_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const orders = (data ?? []) as unknown as OrderRow[];

  const isOpen = (o: OrderRow) => o.payment_status === "paid" && ["placed", "confirmed", "ready"].includes(o.status);
  const awaiting = orders.filter((o) => o.payment_status === "unpaid" && o.status === "placed");
  const open = orders.filter(isOpen);
  const done = orders.filter((o) => o.status === "completed");
  const ready = orders.filter((o) => o.payment_status === "paid" && o.status === "ready");
  const recent = orders.slice(0, 4);

  const first = (fullName ?? "").trim().split(/\s+/)[0];
  const initial = (fullName?.trim() || email || "?").charAt(0).toUpperCase();

  const attention: { text: string; href: string; action: string }[] = [
    ...awaiting.map((o) => ({ text: `Order #${o.number} from ${o.shops.name} is waiting for payment.`, href: "/orders", action: "Pay now" })),
    ...ready.map((o) => ({
      text:
        o.delivery_method === "collection"
          ? `Order #${o.number} from ${o.shops.name} is ready for collection. Have your handover code ready.`
          : o.delivery_method === "seller_delivery"
            ? `Order #${o.number} from ${o.shops.name} is on its way. Have your handover code ready.`
            : `Order #${o.number} from ${o.shops.name} has been posted.`,
      href: "/orders",
      action: "View order",
    })),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      {welcome && (
        <div role="status" className="mb-6 flex flex-col gap-3 rounded-2xl bg-green-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-green-900">
            <strong>Your email is confirmed.</strong> Welcome to Grown Nearby.
          </p>
          <Link href="/" className="shrink-0 rounded-full bg-green-700 px-6 py-2.5 text-center font-semibold text-white hover:bg-green-800">
            Start shopping
          </Link>
        </div>
      )}

      {/* Who you are */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-green-700 text-3xl font-semibold text-white font-display sm:h-20 sm:w-20 sm:text-4xl"
          >
            {initial}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold text-green-900 sm:text-4xl">
              {first ? `Hello, ${first}` : "Your account"}
            </h1>
            <p className="break-all text-sm text-green-900/70">
              {email}
              {since ? ` · Member since ${since}` : ""}
            </p>
          </div>
        </div>
        <form action={signOut}>
          <button className="rounded-full border-2 border-green-700 px-5 py-2 font-semibold text-green-700 hover:bg-green-50">Sign out</button>
        </form>
      </header>

      {/* At a glance */}
      <section aria-label="Your orders at a glance" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Open orders" value={open.length} href="/orders" />
        <Stat label="Waiting for payment" value={awaiting.length} href="/orders" />
        <Stat label="Completed" value={done.length} href="/orders" />
        <Stat label="Orders in total" value={orders.length} href="/orders" />
      </section>

      {attention.length > 0 && (
        <section aria-label="Needs your attention" className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Needs your attention</h2>
          <ul className="mt-2 divide-y divide-amber-200">
            {attention.map((a) => (
              <li key={a.text} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-amber-950">{a.text}</span>
                <Link href={a.href} className="shrink-0 font-semibold text-green-700 underline">{a.action}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Recent orders */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-green-900">Recent orders</h2>
          {orders.length > 0 && <Link href="/orders" className="text-sm font-semibold text-green-700 underline">View all orders</Link>}
        </div>

        {recent.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-green-50 p-8 text-center">
            <p className="font-display text-xl font-semibold text-green-900">Nothing here yet</p>
            <p className="mt-1 text-green-900/80">When you order from a seller near you, it will show up here.</p>
            <Link href="/" className="mt-5 inline-block rounded-full bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
              Browse what’s fresh
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-green-100 rounded-2xl border border-green-100">
            {recent.map((o) => {
              const chip =
                o.payment_status === "unpaid" && o.status === "placed"
                  ? { text: "Awaiting payment", cls: "bg-amber-100 text-amber-900" }
                  : statusInfo(o.status, o.delivery_method);
              const count = o.order_items.reduce((n, i) => n + i.quantity, 0);
              return (
                <li key={o.id}>
                  <Link href="/orders" className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-green-50 sm:p-5">
                    <span className="min-w-0">
                      <span className="block font-semibold text-green-900">
                        {o.order_items[0]?.title ?? "Order"}
                        {o.order_items.length > 1 ? ` and ${o.order_items.length - 1} more` : ""}
                      </span>
                      <span className="block text-sm text-green-900/70">
                        Order #{o.number} · {o.shops.name} · {formatDate(o.created_at)} · {count} item{count === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-semibold">{pounds(o.total_pence)}</span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${chip.cls}`}>{chip.text}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Your details, help */}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="font-display text-xl font-semibold text-green-900">Your details</h2>
          <p className="mt-1 text-sm text-green-900/70">Sellers see your name on your orders.</p>
          <ProfileNameForm name={fullName ?? ""} />
          <dl className="mt-5 space-y-3 border-t border-green-100 pt-5 text-sm">
            <div>
              <dt className="text-green-900/70">Email</dt>
              <dd className="break-all font-semibold">{email}</dd>
            </div>
            <div>
              <dt className="text-green-900/70">Password</dt>
              <dd>
                <Link href="/reset-password" className="font-semibold text-green-700 underline">Change your password</Link>
              </dd>
            </div>
          </dl>
        </section>

        <section className={card}>
          <h2 className="font-display text-xl font-semibold text-green-900">Help and support</h2>
          <ul className="mt-3 divide-y divide-green-100">
            {[
              ["Help centre", "/help", "Answers to common questions"],
              ["Refunds and cancellations", "/refunds", "What happens if something goes wrong"],
              ["Allergens and food safety", "/food-safety", "Before you order"],
              ["Contact us", "/contact", "We’re here to help"],
            ].map(([label, href, hint]) => (
              <li key={href}>
                <Link href={href} className="flex items-center justify-between gap-3 py-3 hover:text-green-700">
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-sm text-green-900/70">{hint}</span>
                  </span>
                  <span aria-hidden="true" className="text-green-700">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Selling */}
      {shop ? (
        <section className="mt-6 flex flex-col gap-4 rounded-2xl bg-green-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-green-900">Your shop: {shop.name}</h2>
            <p className="mt-1 text-green-900/80">Manage your orders, listings and payments.</p>
          </div>
          <Link href="/dashboard" className="shrink-0 rounded-full bg-green-700 px-6 py-3 text-center font-semibold text-white hover:bg-green-800">
            Go to shop manager
          </Link>
        </section>
      ) : (
        <section className="mt-6 flex flex-col gap-4 rounded-2xl bg-green-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-green-900">Turn your hobby into income.</h2>
            <p className="mt-1 text-green-900/80">Open a shop in a few minutes and sell to people in Birmingham.</p>
          </div>
          <Link href="/sell/setup" className="shrink-0 rounded-full border-2 border-green-700 px-6 py-3 text-center font-semibold text-green-700 hover:bg-green-100">
            Open my shop
          </Link>
        </section>
      )}
    </main>
  );
}
