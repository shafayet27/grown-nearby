-- Grown Nearby: home-cooked food is collection or delivery by the seller only
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online.

-- 1. One rule for "can this be sent by courier?", worked out by the database.
--    No courier for: fresh items, anything from a Home Cook, home-cooked meal categories,
--    cakes, desserts and bakery, and meat, poultry, eggs and dairy.
alter table listings add column courier_allowed boolean generated always as (
  not is_perishable
  and source <> 'home_cook'
  and category not in (
    'Indian', 'Thai', 'Chinese', 'Japanese', 'African/Caribbean', 'British/European',
    'Vietnamese', 'World Food', 'Meal Prep', 'Large Parties',
    'Cakes', 'Desserts', 'Bakery',
    'Meat', 'Poultry', 'Eggs', 'Milk & Dairy products'
  )
) stored;

-- 2. Placing an order now uses that rule, so it can't be bypassed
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
      insert into order_items (order_id, listing_id, title, unit, price_pence, quantity)
      values (v_order, v_l.id, v_l.title, v_l.unit, v_l.price_pence, v_qty);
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
