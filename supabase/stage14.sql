-- Grown Nearby: favourites (the heart on listings)
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run
-- Run this BEFORE putting the new site code online. Safe to run more than once.

create table if not exists favourites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table favourites enable row level security;

-- Everyone can only see and change their own favourites
drop policy if exists "own favourites read" on favourites;
create policy "own favourites read" on favourites for select to authenticated using (user_id = auth.uid());
drop policy if exists "own favourites add" on favourites;
create policy "own favourites add" on favourites for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own favourites remove" on favourites;
create policy "own favourites remove" on favourites for delete to authenticated using (user_id = auth.uid());

revoke all on favourites from anon, authenticated;
grant select, insert, delete on favourites to authenticated;
