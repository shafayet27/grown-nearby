-- Grown Nearby: sellers ask to have their account removed, and the team completes it
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run AFTER stage15.sql and BEFORE putting the new site code online. Safe to run more than once.

create table if not exists seller_removal_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  shop_id uuid not null references shops(id) on delete cascade,
  full_name text not null,
  role text not null,
  shop_name text not null,
  address text not null,
  email text not null,
  phone text not null,
  reason text,
  status text not null default 'pending' check (status in ('pending','withdrawn','declined','completed')),
  paused_by_request boolean not null default false,  -- false if the shop was already suspended
  admin_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create unique index if not exists one_pending_removal_per_shop
  on seller_removal_requests (shop_id) where status = 'pending';

alter table seller_removal_requests enable row level security;
drop policy if exists "owner or admin reads removal requests" on seller_removal_requests;
create policy "owner or admin reads removal requests" on seller_removal_requests
  for select to authenticated using (user_id = auth.uid() or is_admin());
revoke all on seller_removal_requests from anon, authenticated;
grant select on seller_removal_requests to authenticated;

-- A seller asks to be removed: the shop pauses straight away
create or replace function request_shop_removal(
  p_full_name text, p_role text, p_shop_name text, p_address text, p_email text, p_phone text, p_reason text
) returns void
language plpgsql security definer set search_path = public
as $$
declare
  s shops%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into s from shops where owner_id = auth.uid() for update;
  if not found or s.closed_at is not null then raise exception 'You don''t have an open shop.'; end if;
  if exists (select 1 from seller_removal_requests where shop_id = s.id and status = 'pending') then
    raise exception 'You''ve already sent a request.';
  end if;
  if length(trim(coalesce(p_full_name, ''))) < 2 or length(trim(coalesce(p_address, ''))) < 5
     or coalesce(p_role, '') not in ('Owner', 'Authorised manager')
     or length(trim(coalesce(p_email, ''))) < 5
     or length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 10 then
    raise exception 'Please fill in all your details.';
  end if;
  if lower(trim(coalesce(p_shop_name, ''))) <> lower(trim(s.name)) then
    raise exception 'The shop name doesn''t match. Type it exactly as it appears on your shop.';
  end if;

  insert into seller_removal_requests
    (user_id, shop_id, full_name, role, shop_name, address, email, phone, reason, paused_by_request)
  values (auth.uid(), s.id, left(trim(p_full_name), 80), p_role, s.name, left(trim(p_address), 250),
          left(trim(p_email), 254), left(trim(p_phone), 20), nullif(left(trim(coalesce(p_reason, '')), 500), ''),
          s.suspended_at is null);

  update shops set suspended_at = coalesce(suspended_at, now()) where id = s.id;
end;
$$;
revoke execute on function request_shop_removal(text, text, text, text, text, text, text) from public, anon;
grant execute on function request_shop_removal(text, text, text, text, text, text, text) to authenticated;

-- Ends a pending request without deleting anything, and reopens the shop if the request paused it
create or replace function end_shop_removal(p_id uuid, p_status text, p_note text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  r seller_removal_requests%rowtype;
begin
  select * into r from seller_removal_requests where id = p_id and status = 'pending' for update;
  if not found then raise exception 'That request couldn''t be found.'; end if;

  if p_status = 'withdrawn' then
    if r.user_id is distinct from auth.uid() then raise exception 'Not allowed.'; end if;
  elsif p_status = 'declined' then
    if not is_admin() then raise exception 'Not allowed.'; end if;
  else
    raise exception 'Invalid status.';
  end if;

  update seller_removal_requests set status = p_status, admin_note = nullif(trim(coalesce(p_note, '')), ''), decided_at = now()
  where id = p_id;

  if r.paused_by_request then
    update shops set suspended_at = null
    where id = r.shop_id and not exists (select 1 from shop_moderation m where m.shop_id = r.shop_id);
  end if;
end;
$$;
revoke execute on function end_shop_removal(uuid, text, text) from public, anon;
grant execute on function end_shop_removal(uuid, text, text) to authenticated;
