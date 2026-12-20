-- Grown Nearby: handover codes
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online. Safe to run more than once.
--
-- Every order gets a secret 4-digit code that only the buyer can see. For collection and
-- delivery by the seller, the seller must type that code in to mark the order completed
-- (which is when they're paid). That proves the buyer really received their food.

-- 1. Where the codes live. Sellers can't read this table, only the buyer of the order can.
create table if not exists order_handover (
  order_id uuid primary key references orders(id) on delete cascade,
  code text not null,
  attempts int not null default 0,
  override_reason text,
  created_at timestamptz not null default now()
);

alter table order_handover enable row level security;

drop policy if exists "buyer reads own code" on order_handover;
create policy "buyer reads own code" on order_handover
  for select to authenticated
  using (exists (select 1 from orders o where o.id = order_handover.order_id and o.buyer_id = auth.uid()));

revoke all on order_handover from anon, authenticated;
grant select on order_handover to authenticated;

-- 2. Every new order gets a code automatically
create or replace function give_order_handover_code() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into order_handover (order_id, code)
  values (new.id, lpad(floor(random() * 10000)::int::text, 4, '0'))
  on conflict (order_id) do nothing;
  return new;
end;
$$;

drop trigger if exists orders_handover_code on orders;
create trigger orders_handover_code after insert on orders
  for each row execute function give_order_handover_code();

-- Orders that already exist get one too
insert into order_handover (order_id, code)
select id, lpad(floor(random() * 10000)::int::text, 4, '0') from orders
on conflict (order_id) do nothing;

-- 3. Checking a code. Only the website's server can call this. After 5 wrong tries the order locks,
--    so a seller can't simply guess all 10,000 possibilities.
create or replace function verify_handover_code(p_order uuid, p_code text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  h order_handover%rowtype;
begin
  select * into h from order_handover where order_id = p_order for update;
  if not found then return 'missing'; end if;
  if h.attempts >= 5 then return 'locked'; end if;
  if h.code = trim(coalesce(p_code, '')) then return 'ok'; end if;

  update order_handover set attempts = attempts + 1 where order_id = p_order;
  if h.attempts + 1 >= 5 then return 'locked'; end if;
  return 'wrong:' || (5 - h.attempts - 1)::text;
end;
$$;

revoke execute on function verify_handover_code(uuid, text) from public, anon, authenticated;
grant execute on function verify_handover_code(uuid, text) to service_role;
