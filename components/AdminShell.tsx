import Link from "next/link";
import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";
import WorkspaceNav from "./WorkspaceNav";

export default async function AdminShell({ children }: { children: React.ReactNode }) {
  await connection();
  const { supabase, userId, isAdmin } = await getAdmin();

  if (!userId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          Please <Link href="/login?next=/admin" className="font-semibold text-green-700 underline">sign in</Link>.
        </p>
      </main>
    );
  }
  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold text-green-900">No access</h1>
        <p className="mt-2">This area is for the Grown Nearby team.</p>
      </main>
    );
  }

  const { count: pending } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending");
  const { count: attention } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .or("and(status.eq.completed,payout_status.eq.failed),and(status.eq.cancelled,payment_status.eq.paid)");

  const { count: leaving } = await supabase.from("seller_removal_requests").select("id", { count: "exact", head: true }).eq("status", "pending");

  return (
    <div className="mx-auto flex max-w-7xl flex-col md:flex-row md:gap-4 md:px-4 md:py-6">
      <aside className="print:hidden md:sticky md:top-20 md:h-fit md:w-60 md:shrink-0">
        <div className="hidden items-center gap-3 px-1 pb-4 md:flex">
          <div aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-900 text-white">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3z" /></svg>
          </div>
          <div>
            <p className="font-bold">Admin</p>
            <p className="text-sm text-green-900/70">Grown Nearby team</p>
          </div>
        </div>
        <WorkspaceNav
          label="Admin"
          items={[
            { href: "/admin", label: "Overview", icon: "home", exact: true },
            { href: "/admin/listings", label: "Listings", icon: "tag", badge: pending ?? 0 },
            { href: "/admin/orders", label: "Orders", icon: "box", badge: attention ?? 0 },
            { href: "/admin/sellers", label: "Sellers", icon: "people", badge: leaving ?? 0 },
            { href: "/admin/reports", label: "Reports", icon: "chart" },
            { href: "/admin/settings", label: "Settings", icon: "gear" },
          ]}
        />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
