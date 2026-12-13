import { createClient } from "@/lib/auth/server";
import { refreshPayoutStatus } from "@/lib/payments";
import { stripeConfigured } from "@/lib/stripe";

type Db = Awaited<ReturnType<typeof createClient>>;

export type Payouts = {
  stripe_account_id: string | null;
  details_submitted: boolean;
  payouts_enabled: boolean;
} | null;

// Who is signed in, and do they have a shop? Used by every seller page.
export async function getSeller() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const userId = claims?.sub ?? null;
  const email = claims?.email as string | undefined;
  const fullName = (claims as { user_metadata?: { full_name?: string } } | undefined)?.user_metadata?.full_name;

  if (!userId) return { supabase, userId: null, email, fullName, shop: null };

  const { data: shop } = await supabase
    .from("shops")
    .select("id,name,description,area")
    .eq("owner_id", userId)
    .maybeSingle();

  return {
    supabase,
    userId,
    email,
    fullName,
    shop: shop as { id: string; name: string; description: string | null; area: string } | null,
  };
}

// The seller's payout status, kept in step with Stripe while set-up isn't finished
export async function loadPayouts(supabase: Db, shopId: string): Promise<Payouts> {
  const { data: row } = await supabase
    .from("shop_payouts")
    .select("stripe_account_id,details_submitted,payouts_enabled")
    .eq("shop_id", shopId)
    .maybeSingle();

  if (row?.stripe_account_id && !row.payouts_enabled && stripeConfigured()) {
    try {
      return (await refreshPayoutStatus(shopId)) ?? row;
    } catch {
      // Stripe didn't answer: show what we had
    }
  }
  return row ?? null;
}
