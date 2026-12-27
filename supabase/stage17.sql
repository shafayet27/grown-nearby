-- Grown Nearby: clear personal details once records are more than seven years old
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run AFTER stage16.sql. Safe to run more than once. Running this file deletes nothing;
-- records are only cleared when an admin presses the button.

-- How many records are past the limit
create or replace function admin_expired_records()
returns table (accounts int, orders int, requests int)
language plpgsql security definer set search_path = public
as $$
declare
  cutoff timestamptz := now() - interval '7 years';
begin
  if not is_admin() then raise exception 'Not allowed.'; end if;
  return query select
    (select count(*)::int from account_closures c where c.closed_at < cutoff),
    (select count(*)::int from public.orders o where o.created_at < cutoff
       and (o.buyer_name not in ('Deleted account', 'Removed') or o.buyer_phone <> ''
            or o.delivery_address is not null or o.delivery_postcode is not null or o.note is not null)),
    (select count(*)::int from seller_removal_requests r
       where r.status <> 'pending' and coalesce(r.decided_at, r.created_at) < cutoff);
end;
$$;
revoke execute on function admin_expired_records() from public, anon;
grant execute on function admin_expired_records() to authenticated;

-- Removes the personal details. Amounts, dates and items stay, so totals still add up.
create or replace function admin_clear_expired_records()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  cutoff timestamptz := now() - interval '7 years';
begin
  if not is_admin() then raise exception 'Not allowed.'; end if;

  update orders set buyer_name = 'Removed', buyer_phone = '',
    delivery_address = null, delivery_postcode = null, note = null
  where created_at < cutoff and buyer_name <> 'Deleted account';

  update orders set buyer_phone = '', delivery_address = null, delivery_postcode = null, note = null
  where created_at < cutoff and buyer_name = 'Deleted account';

  -- Sellers whose accounts were closed more than seven years ago
  delete from shop_private where shop_id in (
    select s.id from shops s join account_closures c on c.user_id = s.owner_id where c.closed_at < cutoff);
  delete from shop_moderation where shop_id in (
    select s.id from shops s join account_closures c on c.user_id = s.owner_id where c.closed_at < cutoff);
  update shops set name = 'Closed shop ' || left(id::text, 8), description = null
  where owner_id in (select c.user_id from account_closures c where c.closed_at < cutoff);

  delete from seller_removal_requests
  where status <> 'pending' and coalesce(decided_at, created_at) < cutoff;

  delete from account_closures where closed_at < cutoff;
end;
$$;
revoke execute on function admin_clear_expired_records() from public, anon;
grant execute on function admin_clear_expired_records() to authenticated;
