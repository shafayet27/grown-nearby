-- Grown Nearby: people can delete their own account
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online. Safe to run more than once.
--
-- Accounts are closed and anonymised rather than wiped, because order and money
-- records must be kept for tax purposes.

alter table shops add column if not exists closed_at timestamptz;

-- A private note that an account was closed. For sellers we keep the name too, as we may
-- have to report seller details to HMRC. Only the website's server can read this.
create table if not exists account_closures (
  user_id uuid primary key,
  seller_name text,
  closed_at timestamptz not null default now()
);
alter table account_closures enable row level security;
revoke all on account_closures from anon, authenticated;

create or replace function close_account(p_user uuid, p_name text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_shop uuid;
begin
  if exists (select 1 from admins where user_id = p_user) then
    raise exception 'Team accounts can''t be deleted here.';
  end if;

  select id into v_shop from shops where owner_id = p_user;

  -- Nothing can be left unfinished
  if exists (select 1 from orders where buyer_id = p_user and payment_status = 'paid'
             and status <> 'completed') then
    raise exception 'You have an order in progress or a refund on its way. Please wait until it''s finished.';
  end if;
  if v_shop is not null and exists (select 1 from orders where shop_id = v_shop and payment_status = 'paid'
             and status <> 'completed') then
    raise exception 'Your shop has orders in progress or refunds pending. Please finish or cancel them first.';
  end if;
  if v_shop is not null and exists (select 1 from orders where shop_id = v_shop and payment_status = 'paid'
             and status = 'completed' and payout_status <> 'paid') then
    raise exception 'You still have a payout waiting. Please contact us, or try again once you''ve been paid.';
  end if;

  -- Orders that were never paid for are cancelled
  update orders set status = 'cancelled', updated_at = now()
  where payment_status = 'unpaid' and status = 'placed'
    and (buyer_id = p_user or shop_id = v_shop);

  -- Remove the person's details from their past orders, keeping the amounts
  update orders set buyer_name = 'Deleted account', buyer_phone = '',
    delivery_address = null, delivery_postcode = null, note = null
  where buyer_id = p_user;

  delete from favourites where user_id = p_user;

  if v_shop is not null then
    update shops set closed_at = coalesce(closed_at, now()), suspended_at = coalesce(suspended_at, now()),
      description = null where id = v_shop;
    delete from listings where shop_id = v_shop;
    delete from delivery_options where shop_id = v_shop;
    delete from shop_contact where shop_id = v_shop;
    insert into account_closures (user_id, seller_name) values (p_user, nullif(trim(p_name), ''))
    on conflict (user_id) do nothing;
  else
    insert into account_closures (user_id) values (p_user) on conflict (user_id) do nothing;
  end if;
end;
$$;
revoke execute on function close_account(uuid, text) from public, anon, authenticated;
grant execute on function close_account(uuid, text) to service_role;
