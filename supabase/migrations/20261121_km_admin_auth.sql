-- KavisMart admin authorization: REVIEW BEFORE APPLYING TO EXISTING PROJECT.
-- Does not assign any administrator automatically.
begin;
create table if not exists public.km_admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.km_admin_members enable row level security;
revoke all on table public.km_admin_members from public, anon, authenticated;
-- Do not create any browser-accessible insert/update/delete policies.
create or replace function public.km_is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1 from public.km_admin_members m
      where m.user_id = auth.uid()
    );
$$;
revoke all on function public.km_is_admin() from public, anon;
grant execute on function public.km_is_admin() to authenticated;
commit;
-- Bootstrap: a trusted database administrator must separately insert the
-- verified auth.users.id for the intended owner via privileged SQL tooling.
-- Do not use client-side SQL or public API endpoints to bootstrap admins.
