-- Grown Nearby: new categories (main category, product categories, meat types)
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online.

-- 1. New columns -----------------------------------------------------------------
-- "source" is the main category a seller picks. Organic is not stored here: it stays a verified
-- claim, so a listing only shows as Organic once you've checked the certificate.
alter table listings
  add column source text not null default 'home_grown'
    check (source in ('local_farmers', 'home_grown', 'our_own', 'home_cook')),
  add column subcategory text;

-- 2. Move existing listings onto the new product categories ----------------------
-- The "send back for approval" rule must not fire during this move.
alter table listings disable trigger listings_reset_review;

alter table listings drop constraint if exists listings_category_check;

update listings set category = case
  when category = 'Eggs & dairy' and title ~* '(milk|cheese|yog|butter|cream|kefir)' then 'Milk & Dairy products'
  when category = 'Eggs & dairy' then 'Eggs'
  when category = 'Veg & fruit' and title ~* '(apple|pear|plum|berry|berries|fruit|rhubarb|cherr|grape|orange|lemon)' then 'Fruits'
  when category = 'Veg & fruit' then 'Vegetables'
  when category = 'Honey & preserves' then 'Honey & Preserves'
  when category = 'Bakes' and title ~* '(cake|brownie|cupcake)' then 'Cakes'
  when category = 'Bakes' then 'Bakery'
  else category
end;

alter table listings add constraint listings_category_check check (category in (
  'Eggs', 'Poultry', 'Vegetables', 'Microgreens', 'Fruits', 'Milk & Dairy products',
  'Honey & Preserves', 'Bakery', 'Cakes', 'Desserts', 'Meat',
  'Indian', 'Thai', 'Chinese', 'Japanese', 'African/Caribbean', 'British/European',
  'Vietnamese', 'Meal Prep', 'Large Parties', 'World Food'
));

-- Meat needs a type; nothing else has one
alter table listings add constraint listings_subcategory_check check (
  (category = 'Meat' and subcategory in ('Beef', 'Pork', 'Lamb', 'Goat', 'Venison'))
  or (category <> 'Meat' and subcategory is null)
);

alter table listings enable trigger listings_reset_review;

-- 3. Let sellers save the two new fields (sellers still can't touch approval fields) -------
revoke insert, update on listings from anon, authenticated;
grant insert (shop_id, title, description, category, subcategory, source, price_pence, unit, is_organic,
              organic_cert_ref, is_perishable, allergens, active) on listings to authenticated;
grant update (title, description, category, subcategory, source, price_pence, unit, is_organic,
              organic_cert_ref, is_perishable, allergens, active) on listings to authenticated;

-- 4. Changing the category or source sends a listing back for approval, like other key details
create or replace function listings_reset_review() returns trigger
language plpgsql set search_path = public
as $$
begin
  if is_admin() then return new; end if;
  if (new.title, new.description, new.category, new.subcategory, new.source, new.allergens,
      new.is_perishable, new.is_organic, new.organic_cert_ref)
     is distinct from
     (old.title, old.description, old.category, old.subcategory, old.source, old.allergens,
      old.is_perishable, old.is_organic, old.organic_cert_ref)
  then
    new.status := 'pending';
    new.organic_verified := false;
    new.review_note := null;
  end if;
  return new;
end;
$$;

-- 5. "Our own product" can only be set by the Grown Nearby team ------------------------
-- (The SQL editor and the server count as the team.)
create or replace function listings_guard_source() returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.source = 'our_own' and auth.uid() is not null and not is_admin() then
    raise exception 'Only the Grown Nearby team can use that category.';
  end if;
  return new;
end;
$$;
create trigger listings_guard_source before insert or update on listings
  for each row execute function listings_guard_source();
