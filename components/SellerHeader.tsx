import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import ShopLink from "./ShopLink";
import MobileAccountMenu from "./MobileAccountMenu";

const menuItem = "block w-full rounded-xl px-3 py-3 text-left font-semibold hover:bg-green-50";

export default function SellerHeader({ badge = "Shop manager", showShopLink = true }: { badge?: string; showShopLink?: boolean }) {
  return (
    <header className="print:hidden sticky top-0 z-20 border-b border-green-100 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-green-700">
          Grown Nearby
        </Link>
        <span className="hidden rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800 sm:inline">
          {badge}
        </span>
        <nav aria-label="Account" className="ml-auto hidden items-center gap-0.5 text-sm font-semibold sm:flex">
          {showShopLink && (
            <Suspense fallback={null}>
              <ShopLink />
            </Suspense>
          )}
          <Link href="/" className="rounded-full px-3 py-2 hover:bg-green-50">
            Marketplace
          </Link>
          <form action={signOut}>
            <button className="rounded-full px-3 py-2 hover:bg-green-50">Sign out</button>
          </form>
        </nav>

        {/* On phones the same choices live behind one account button */}
        <MobileAccountMenu>
          <p className="px-3 pb-1 pt-2 text-xs font-semibold text-green-900/60">{badge}</p>
          {showShopLink && (
            <>
              <Suspense fallback={null}>
                <ShopLink className={menuItem} />
              </Suspense>
              <Link href="/dashboard/settings" className={menuItem}>Settings</Link>
            </>
          )}
          <Link href="/" className={menuItem}>Marketplace</Link>
          <Link href="/orders" className={menuItem}>My purchases</Link>
          <Link href="/help" className={menuItem}>Help</Link>
          <form action={signOut} className="mt-1 border-t border-green-100 pt-1">
            <button className={menuItem}>Sign out</button>
          </form>
        </MobileAccountMenu>
      </div>
    </header>
  );
}
