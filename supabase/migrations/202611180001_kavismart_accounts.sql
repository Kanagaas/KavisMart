-- KavisMart shared customer identity and private project storage
-- Apply once in Supabase SQL Editor. Uses Supabase Auth (auth.users) as the identity source.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled project',
  app_key text not null default 'studio',
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_updated_idx
  on public.projects(user_id, updated_at desc);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;

drop policy if exists "profile select own" on public.profiles;
create policy "profile select own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "projects select own" on public.projects;
create policy "projects select own" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "projects insert own" on public.projects;
create policy "projects insert own" on public.projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "projects update own" on public.projects;
create policy "projects update own" on public.projects
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "projects delete own" on public.projects;
create policy "projects delete own" on public.projects
  for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
