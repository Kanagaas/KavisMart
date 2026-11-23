-- KavisMart Platform Foundation + PDF Studio V1
-- Apply to a non-production/preview database first; review before production.

create table if not exists public.km_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credits_balance integer not null default 50 check (credits_balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.km_pdf_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  extracted_text text not null default '',
  latest_result text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.km_credit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  event_type text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

alter table public.km_accounts enable row level security;
alter table public.km_pdf_projects enable row level security;
alter table public.km_credit_events enable row level security;

insert into public.km_accounts(user_id,credits_balance) select id,50 from auth.users on conflict(user_id) do nothing;\n\ncreate policy "accounts read own" on public.km_accounts for select to authenticated using (auth.uid()=user_id);
create policy "pdf projects own access" on public.km_pdf_projects for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "credit events read own" on public.km_credit_events for select to authenticated using (auth.uid()=user_id);

create or replace function public.km_new_account()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.km_accounts(user_id,credits_balance) values (new.id,50)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists km_create_account on auth.users;
create trigger km_create_account after insert on auth.users
for each row execute procedure public.km_new_account();

create or replace function public.km_spend_credit(p_event_type text, p_reference_id uuid default null)
returns integer language plpgsql security definer set search_path=public
as $$
declare uid uuid := auth.uid(); new_balance integer;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  update public.km_accounts set credits_balance=credits_balance-1,updated_at=now()
  where user_id=uid and credits_balance>0 returning credits_balance into new_balance;
  if new_balance is null then raise exception 'Insufficient credits'; end if;
  insert into public.km_credit_events(user_id,amount,event_type,reference_id)
  values(uid,-1,p_event_type,p_reference_id);
  return new_balance;
end;
$$;
revoke all on function public.km_spend_credit(text,uuid) from public;
grant execute on function public.km_spend_credit(text,uuid) to authenticated;
