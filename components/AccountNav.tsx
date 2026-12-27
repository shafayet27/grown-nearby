import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/auth/server";
import { signOut } from "@/app/auth/actions";
import { HeartIcon, UserIcon } from "./icons";
import BasketLink from "./BasketLink";
import MobileAccountMenu from "./MobileAccountMenu";

const iconLink = "grid h-10 w-10 place-items-center rounded-full text-green-900 hover:bg-green-50";
const textLink = "hidden rounded-full px-3 py-2 text-sm font-medium hover:bg-green-50";
const menuItem = "block w-full rounded-xl px-3 py-3 text-left font-semibold hover:bg-green-50";

// Pure layout: used as the loading placeholder (signed out) and as the real thing
export function AccountLinks({ signedIn, seller = false }: { signedIn: boolean; seller?: boolean }) {
  const home = seller ? "/dashboard" : "/account";
  return (
    <nav className="ml-auto flex items-center gap-1 md:ml-0" aria-label="Account">
      <Link href={signedIn ? home : "/sell"} className={`${textLink} lg:block`}>
        {signedIn ? (seller ? "Shop manager" : "My account") : "Sell on Grown Nearby"}
      </Link>
      {signedIn ? (
        <>
          <Link href="/orders" className={`${textLink} md:block`}>My orders</Link>
          <form action={signOut} className="hidden md:block">
            <button className="rounded-full px-3 py-2 text-sm font-medium hover:bg-green-50">Sign out</button>
          </form>
        </>
      ) : (
        <Link href="/login" className={`${textLink} md:block`}>Sign in</Link>
      )}
      <Link href="/favourites" aria-label="Favourites" className={iconLink}>
        <HeartIcon />
      </Link>
      {signedIn ? (
        // On phones and tablets the account choices, including sign out, live behind one button
        <MobileAccountMenu className="relative lg:hidden" buttonClassName={iconLink}>
          <Link href="/account" className={menuItem}>My account</Link>
          <Link href="/orders" className={menuItem}>My orders</Link>
          <Link href="/favourites" className={menuItem}>Favourites</Link>
          {seller ? (
            <Link href="/dashboard" className={menuItem}>Shop manager</Link>
          ) : (
            <Link href="/sell" className={menuItem}>Sell on Grown Nearby</Link>
          )}
          <Link href="/help" className={menuItem}>Help</Link>
          <form action={signOut} className="mt-1 border-t border-green-100 pt-1">
            <button className={menuItem}>Sign out</button>
          </form>
        </MobileAccountMenu>
      ) : (
        <Link href="/login" aria-label="Sign in" className={`${iconLink} md:hidden`}>
          <UserIcon />
        </Link>
      )}
      <BasketLink className={iconLink} />
    </nav>
  );
}

// Depends on who is visiting, so it must wait for the real request (and sit inside <Suspense>)
export async function AccountNav() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  let seller = false;
  if (userId) {
    const { data: shop } = await supabase.from("shops").select("id").eq("owner_id", userId).maybeSingle();
    seller = Boolean(shop);
  }
  return <AccountLinks signedIn={Boolean(userId)} seller={seller} />;
}
