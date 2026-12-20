-- Grown Nearby: seller contact number
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Safe to run more than once.

-- 1. A private place to keep each shop's contact phone number
create table if not exists shop_contact (
  shop_id uuid primary key references shops(id) on delete cascade,
  phone text not null,
  updated_at timestamptz not null default now()
);

alter table shop_contact enable row level security;

-- The shop's owner and admins can read it. Nobody can write to the table directly.
drop policy if exists "owner reads contact" on shop_contact;
create policy "owner reads contact" on shop_contact
  for select to authenticated
  using (exists (select 1 from shops s where s.id = shop_contact.shop_id and s.owner_id = auth.uid()) or is_admin());

revoke all on shop_contact from anon, authenticated;
grant select on shop_contact to authenticated;

-- 2. Sellers save their number through this function (it checks the number and the owner)
create or replace function set_shop_phone(p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop uuid;
  v_phone text := trim(p_phone);
  v_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;

  select id into v_shop from shops where owner_id = auth.uid();
  if v_shop is null then
    raise exception 'You don''t have a shop yet.';
  end if;

  if length(v_digits) < 10 or length(v_digits) > 15 or length(v_phone) > 20 then
    raise exception 'Please enter a phone number buyers can reach you on.';
  end if;

  insert into shop_contact (shop_id, phone) values (v_shop, v_phone)
  on conflict (shop_id) do update set phone = excluded.phone, updated_at = now();
end;
$$;

revoke execute on function set_shop_phone(text) from public, anon;
grant execute on function set_shop_phone(text) to authenticated;

-- 3. A buyer can see the seller's number only for their own paid orders that aren't cancelled
create or replace function order_seller_contacts(p_orders uuid[])
returns table (order_id uuid, phone text)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, c.phone
  from orders o
  join shop_contact c on c.shop_id = o.shop_id
  where o.id = any(p_orders)
    and o.buyer_id = auth.uid()
    and o.payment_status = 'paid'
    and o.status <> 'cancelled';
$$;

revoke execute on function order_seller_contacts(uuid[]) from public, anon;
grant execute on function order_seller_contacts(uuid[]) to authenticated;
