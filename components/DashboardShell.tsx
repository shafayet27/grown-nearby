import Link from "next/link";
import { connection } from "next/server";
import { getSeller } from "@/lib/seller";
import WorkspaceNav from "./WorkspaceNav";
import PauseShopButton from "./PauseShopButton";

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

  const { data: state } = await supabase.from("shops").select("suspended_at,paused_at,paused_by").eq("id", shop.id).maybeSingle();
  const paused = Boolean(state?.paused_at);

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
      <div className="min-w-0 flex-1">
        {/* A suspended shop can't be switched on or off by the seller */}
        {state && !state.suspended_at && (
          <div className={`mx-4 mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 p-3 print:hidden md:mt-0 ${paused ? "border-amber-300 bg-amber-50" : "border-green-100"}`}>
            <p className="text-sm">
              <span className="block font-bold">{paused ? "Your shop is paused" : "Your shop is online"}</span>
              <span className="text-green-900/70">
                {paused
                  ? `${state.paused_by === "team" ? "Our team paused it for you. " : ""}Buyers can’t see your listings or order. Please still complete paid orders.`
                  : "Pause it any time you can’t take orders."}
              </span>
            </p>
            <PauseShopButton shopId={shop.id} paused={paused} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
