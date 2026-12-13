-- Grown Nearby: reports
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online.

-- Sellers can now still see orders that were refunded, so their reports and records stay complete.
drop policy "buyer or seller reads orders" on orders;
create policy "buyer or seller reads orders" on orders for select using (
  buyer_id = auth.uid()
  or (payment_status in ('paid', 'refunded') and exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()))
  or is_admin()
);
