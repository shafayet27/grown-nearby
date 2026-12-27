-- Grown Nearby: pause a shop (and bring it back) with one click
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online. Safe to run more than once.
--
-- A pause is separate from a suspension: the seller can undo a pause, never a suspension.

alter table shops add column if not exists paused_at timestamptz;
alter table shops add column if not exists paused_by text check (paused_by in ('seller','team'));

-- The shop's owner, or an admin on their behalf
create or replace function set_shop_paused(p_shop uuid, p_paused boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  s shops%rowtype;
  v_owner boolean;
begin
  select * into s from shops where id = p_shop for update;
  if not found or s.closed_at is not null then raise exception 'That shop couldn''t be found.'; end if;
  v_owner := s.owner_id is not distinct from auth.uid() and auth.uid() is not null;
  if not v_owner and not is_admin() then raise exception 'Not allowed.'; end if;

  if p_paused then
    update shops set paused_at = coalesce(paused_at, now()),
      paused_by = coalesce(paused_by, case when v_owner then 'seller' else 'team' end)
    where id = p_shop;
  else
    update shops set paused_at = null, paused_by = null where id = p_shop;
  end if;
end;
$$;
revoke execute on function set_shop_paused(uuid, boolean) from public, anon;
grant execute on function set_shop_paused(uuid, boolean) to authenticated;

-- Buyers can't see listings from a suspended or paused shop (the owner and admins still can)
drop policy if exists "listings readable" on listings;
create policy "listings readable" on listings for select using (
  (active and status = 'approved'
     and not exists (select 1 from shops s where s.id = listings.shop_id
                     and (s.suspended_at is not null or s.paused_at is not null)))
  or exists (select 1 from shops s where s.id = listings.shop_id and s.owner_id = auth.uid())
  or is_admin()
);

-- Nobody can place a new order with a paused shop
create or replace function refuse_order_for_paused_shop() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from shops where id = new.shop_id and paused_at is not null) then
    raise exception 'One of the sellers in your basket isn''t taking orders right now. Please remove their items and try again.';
  end if;
  return new;
end;
$$;
drop trigger if exists orders_refuse_paused on orders;
create trigger orders_refuse_paused before insert on orders
  for each row execute function refuse_order_for_paused_shop();
