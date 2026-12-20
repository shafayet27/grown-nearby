-- Grown Nearby: admin tools (suspend a seller, remove a listing)
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online. Safe to run more than once.

-- 1. A shop can be suspended
alter table shops add column if not exists suspended_at timestamptz;

-- The reason is kept privately: only the shop's owner and admins can read it
create table if not exists shop_moderation (
  shop_id uuid primary key references shops(id) on delete cascade,
  reason text not null,
  suspended_by uuid,
  suspended_at timestamptz not null default now()
);
alter table shop_moderation enable row level security;
drop policy if exists "owner or admin reads moderation" on shop_moderation;
create policy "owner or admin reads moderation" on shop_moderation
  for select to authenticated
  using (exists (select 1 from shops s where s.id = shop_moderation.shop_id and s.owner_id = auth.uid()) or is_admin());
revoke all on shop_moderation from anon, authenticated;
grant select on shop_moderation to authenticated;

-- 2. Listings can be "removed" by an admin
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'listings'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%status%'
  loop
    execute format('alter table listings drop constraint %I', c.conname);
  end loop;
end $$;
alter table listings add constraint listings_status_check
  check (status in ('pending','approved','rejected','removed'));

-- 3. Buyers can't see listings from a suspended shop (the shop's owner and admins still can)
drop policy if exists "listings readable" on listings;
create policy "listings readable" on listings for select using (
  (active and status = 'approved'
     and not exists (select 1 from shops s where s.id = listings.shop_id and s.suspended_at is not null))
  or exists (select 1 from shops s where s.id = listings.shop_id and s.owner_id = auth.uid())
  or is_admin()
);

-- 4. A removed listing stays removed even if the seller edits it
create or replace function listings_reset_review() returns trigger
language plpgsql set search_path = public
as $$
begin
  if is_admin() then return new; end if;
  if old.status = 'removed' then
    new.status := 'removed';
    return new;
  end if;
  if (new.title, new.description, new.category, new.allergens, new.is_perishable, new.is_organic, new.organic_cert_ref)
     is distinct from
     (old.title, old.description, old.category, old.allergens, old.is_perishable, old.is_organic, old.organic_cert_ref)
  then
    new.status := 'pending';
    new.organic_verified := false;
    new.review_note := null;
  end if;
  return new;
end;
$$;

-- 5. The admin actions (each one checks the caller is an admin)
create or replace function admin_set_shop_suspended(p_shop uuid, p_suspended boolean, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Not allowed.'; end if;
  if not exists (select 1 from shops where id = p_shop) then raise exception 'That shop couldn''t be found.'; end if;

  if p_suspended then
    if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Please give a short reason.'; end if;
    update shops set suspended_at = coalesce(suspended_at, now()) where id = p_shop;
    insert into shop_moderation (shop_id, reason, suspended_by) values (p_shop, trim(p_reason), auth.uid())
    on conflict (shop_id) do update set reason = excluded.reason, suspended_by = excluded.suspended_by, suspended_at = now();
  else
    update shops set suspended_at = null where id = p_shop;
    delete from shop_moderation where shop_id = p_shop;
  end if;
end;
$$;
revoke execute on function admin_set_shop_suspended(uuid, boolean, text) from public, anon;
grant execute on function admin_set_shop_suspended(uuid, boolean, text) to authenticated;

create or replace function admin_set_listing_removed(p_listing uuid, p_removed boolean, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Not allowed.'; end if;

  if p_removed then
    if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Please give a short reason.'; end if;
    update listings set status = 'removed', review_note = trim(p_reason), reviewed_at = now(), organic_verified = false
    where id = p_listing and status <> 'removed';
  else
    -- Restoring sends it back to the review queue rather than straight to the shop window
    update listings set status = 'pending', review_note = null where id = p_listing and status = 'removed';
  end if;
end;
$$;
revoke execute on function admin_set_listing_removed(uuid, boolean, text) from public, anon;
grant execute on function admin_set_listing_removed(uuid, boolean, text) to authenticated;

-- 6. Nobody can place a new order with a suspended shop
create or replace function place_orders(
  p_name text, p_phone text, p_address text, p_postcode text, p_note text, p_groups jsonb
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_group uuid := gen_random_uuid();
  v_pct numeric(5,2);
  g jsonb;
  it jsonb;
  v_shop uuid;
  v_method text;
  v_opt delivery_options%rowtype;
  v_l listings%rowtype;
  v_order uuid;
  v_sub int;
  v_comm int;
  v_qty int;
  v_perish boolean;
  v_pc text := null;
  v_needs_addr boolean := false;
begin
  if v_uid is null then raise exception 'Please sign in first.'; end if;
  if jsonb_typeof(p_groups) <> 'array' or jsonb_array_length(p_groups) = 0 or jsonb_array_length(p_groups) > 10 then
    raise exception 'Your basket is empty.';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Please enter your name.'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 10 then
    raise exception 'Please enter a phone number the seller can reach you on.';
  end if;

  select commission_percent into v_pct from platform_settings where id = 1;
  v_pct := coalesce(v_pct, 10);

  for g in select * from jsonb_array_elements(p_groups) loop
    if coalesce(g->>'method', '') <> 'collection' then v_needs_addr := true; end if;
  end loop;

  if v_needs_addr then
    if length(trim(coalesce(p_address, ''))) < 5 then raise exception 'Please enter your delivery address.'; end if;
    v_pc := upper(replace(trim(coalesce(p_postcode, '')), ' ', ''));
    v_pc := regexp_replace(v_pc, '^(.*)(...)$', '\1 \2');
    if not exists (select 1 from cities where active and v_pc ~ postcode_regex) then
      raise exception 'We only deliver within Birmingham for now. Please enter a Birmingham postcode.';
    end if;
  end if;

  for g in select * from jsonb_array_elements(p_groups) loop
    v_shop := (g->>'shop_id')::uuid;
    v_method := g->>'method';

    if v_method not in ('collection', 'seller_delivery', 'courier') then
      raise exception 'Please choose how you want to get each order.';
    end if;
    if jsonb_typeof(g->'items') <> 'array' or jsonb_array_length(g->'items') = 0 or jsonb_array_length(g->'items') > 30 then
      raise exception 'Your basket is empty.';
    end if;
    if not exists (select 1 from shops where id = v_shop) then
      raise exception 'One of the sellers is no longer available.';
    end if;
    if exists (select 1 from shops where id = v_shop and suspended_at is not null) then
      raise exception 'One of the sellers in your basket isn''t taking orders right now. Please remove their items and try again.';
    end if;
    if exists (select 1 from shops where id = v_shop and owner_id = v_uid) then
      raise exception 'You can''t order from your own shop.';
    end if;
    if not exists (select 1 from shop_payouts where shop_id = v_shop and payouts_enabled) then
      raise exception 'One of the sellers in your basket can''t take payments yet. Please try again later.';
    end if;

    select * into v_opt from delivery_options where shop_id = v_shop and method = v_method;
    if not found then raise exception 'That delivery option isn''t available from this seller.'; end if;

    insert into orders (buyer_id, shop_id, delivery_method, courier, delivery_fee_pence, payment_group,
                        buyer_name, buyer_phone, delivery_address, delivery_postcode, note)
    values (v_uid, v_shop, v_method, v_opt.courier, v_opt.fee_pence, v_group,
            trim(p_name), trim(p_phone),
            case when v_method = 'collection' then null else trim(p_address) end,
            case when v_method = 'collection' then null else v_pc end,
            nullif(trim(coalesce(p_note, '')), ''))
    returning id into v_order;

    v_sub := 0;
    v_perish := false;
    for it in select * from jsonb_array_elements(g->'items') loop
      v_qty := (it->>'quantity')::int;
      if v_qty < 1 or v_qty > 20 then raise exception 'Quantities must be between 1 and 20.'; end if;

      select * into v_l from listings
      where id = (it->>'listing_id')::uuid and shop_id = v_shop and active and status = 'approved';
      if not found then
        raise exception 'An item in your basket is no longer available. Please check your basket.';
      end if;

      if not v_l.courier_allowed then v_perish := true; end if;
      insert into order_items (order_id, listing_id, title, unit, price_pence, quantity, allergens)
      values (v_order, v_l.id, v_l.title, v_l.unit, v_l.price_pence, v_qty, v_l.allergens);
      v_sub := v_sub + v_l.price_pence * v_qty;
    end loop;

    if v_method = 'courier' and v_perish then
      raise exception 'Fresh and home-cooked food can''t be sent by courier. Please choose collection or delivery by the seller.';
    end if;

    -- Commission is taken on the items. Delivery fees go to the seller in full.
    v_comm := round(v_sub * v_pct / 100.0)::int;
    update orders set
      subtotal_pence = v_sub,
      total_pence = v_sub + v_opt.fee_pence,
      commission_percent = v_pct,
      commission_pence = v_comm,
      seller_amount_pence = v_sub - v_comm + v_opt.fee_pence
    where id = v_order;
  end loop;

  return v_group;
end;
$$;
revoke execute on function place_orders(text, text, text, text, text, jsonb) from public, anon;
grant execute on function place_orders(text, text, text, text, text, jsonb) to authenticated;
