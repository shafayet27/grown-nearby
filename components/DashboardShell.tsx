import Link from "next/link";
import { connection } from "next/server";
import { getSeller } from "@/lib/seller";
import WorkspaceNav from "./WorkspaceNav";

// Wraps every page under /dashboard. Sellers get the shop manager menu; buyers just see their page.
export default async function DashboardShell({ children }: { children: React.ReactNode }) {
  await connection();
  const { supabase, shop } = await getSeller();
  if (!shop) return <>{children}</>;

  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shop.id)
    .eq("status", "placed");

  return (
    <div className="mx-auto flex max-w-7xl flex-col md:flex-row md:gap-4 md:px-4 md:py-6">
      <aside className="print:hidden md:sticky md:top-20 md:h-fit md:w-60 md:shrink-0">
        <div className="hidden items-center gap-3 px-1 pb-4 md:flex">
          <div aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-700 text-xl font-extrabold text-white">
            {shop.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold">{shop.name}</p>
            <Link href={`/shop/${shop.id}`} className="text-sm font-semibold text-green-700 underline">View your shop</Link>
          </div>
        </div>
        <WorkspaceNav
          label="Shop manager"
          items={[
            { href: "/dashboard", label: "Overview", icon: "home", exact: true },
            { href: "/dashboard/orders", label: "Orders", icon: "box", badge: count ?? 0 },
            { href: "/dashboard/listings", label: "Listings", icon: "tag" },
            { href: "/dashboard/payments", label: "Payments", icon: "wallet" },
            { href: "/dashboard/reports", label: "Reports", icon: "chart" },
            { href: "/dashboard/settings", label: "Settings", icon: "gear" },
          ]}
        />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
