-- Grown Nearby: sellers can change their delivery options and charges later
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run

create or replace function set_delivery_options(p_options jsonb) returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_shop uuid;
  o jsonb;
begin
  select id into v_shop from shops where owner_id = auth.uid();
  if v_shop is null then
    raise exception 'You don''t have a shop yet.';
  end if;
  if jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) = 0 then
    raise exception 'Choose at least one way for buyers to get your food.';
  end if;

  -- All or nothing: if anything below fails, nothing changes
  delete from delivery_options where shop_id = v_shop;

  for o in select * from jsonb_array_elements(p_options) loop
    insert into delivery_options (shop_id, method, fee_pence, courier, notes)
    values (
      v_shop,
      o->>'method',
      coalesce((o->>'fee_pence')::int, 0),
      nullif(o->>'courier', ''),
      nullif(trim(o->>'notes'), '')
    );
  end loop;
end;
$$;

revoke execute on function set_delivery_options(jsonb) from public, anon;
grant execute on function set_delivery_options(jsonb) to authenticated;
