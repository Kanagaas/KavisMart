-- KavisMart Backend V1 consolidated migration
-- Idempotent foundation. Run in Supabase SQL Editor or via migrations.
-- Assumes profiles/projects/user_credits/subscriptions may already exist.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.user_credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credits integer not null default 0 check (credits >= 0),
  updated_at timestamptz default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null,
  provider text,
  provider_subscription_id text,
  status text not null default 'pending',
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  transaction_type text not null check (transaction_type in ('purchase','usage','refund','bonus','adjustment')),
  description text,
  reference_id text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.user_credits enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_transactions enable row level security;

-- Policies: replace known policies safely
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Users can view own projects" on public.projects;
create policy "Users can view own projects" on public.projects for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users can insert own projects" on public.projects;
create policy "Users can insert own projects" on public.projects for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can update own projects" on public.projects;
create policy "Users can update own projects" on public.projects for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can delete own projects" on public.projects for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Users can view own credits" on public.user_credits;
create policy "Users can view own credits" on public.user_credits for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users can view own subscriptions" on public.subscriptions;
create policy "Users can view own subscriptions" on public.subscriptions for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users can view own credit transactions" on public.credit_transactions;
create policy "Users can view own credit transactions" on public.credit_transactions for select to authenticated using (user_id = auth.uid());

create index if not exists projects_user_id_idx on public.projects(user_id);
create index if not exists subscriptions_user_id_idx on public.subscriptions(user_id);
create index if not exists credit_transactions_user_id_idx on public.credit_transactions(user_id);
create index if not exists credit_transactions_created_at_idx on public.credit_transactions(created_at);

-- Signup trigger: create profile and zero-credit account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;

  insert into public.user_credits(user_id, credits)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Atomically consume credits for authenticated user. Returns new balance.
create or replace function public.consume_credits(p_amount integer, p_description text default null, p_reference_id text default null)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare v_balance integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000 then raise exception 'Invalid credit amount'; end if;

  update public.user_credits
    set credits = credits - p_amount, updated_at = now()
    where user_id = auth.uid() and credits >= p_amount
    returning credits into v_balance;

  if v_balance is null then raise exception 'Insufficient credits or credit account missing'; end if;

  insert into public.credit_transactions(user_id, amount, transaction_type, description, reference_id)
  values (auth.uid(), -p_amount, 'usage', p_description, p_reference_id);

  return v_balance;
end;
$$;

revoke all on function public.consume_credits(integer,text,text) from public;
grant execute on function public.consume_credits(integer,text,text) to authenticated;

-- Credit additions and subscription mutations remain server/admin-only.
