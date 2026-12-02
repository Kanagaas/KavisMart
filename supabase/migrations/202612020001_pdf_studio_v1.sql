-- KavisMart PDF Studio V1: additive schema. Development only; production requires separate approval.
create table if not exists public.pdf_studio_files (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 object_key text not null unique, original_name text not null, mime_type text not null default 'application/pdf',
 byte_size bigint not null check(byte_size>=0), created_at timestamptz not null default now()
);
alter table public.pdf_studio_files enable row level security;
drop policy if exists "pdf files select own" on public.pdf_studio_files;
create policy "pdf files select own" on public.pdf_studio_files for select to authenticated using(user_id=(select auth.uid()));
create table if not exists public.pdf_studio_usage (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 operation text not null check(operation in ('summarize','ask')), credits integer not null check(credits>0), model text, created_at timestamptz not null default now()
);
alter table public.pdf_studio_usage enable row level security;
drop policy if exists "pdf usage select own" on public.pdf_studio_usage;
create policy "pdf usage select own" on public.pdf_studio_usage for select to authenticated using(user_id=(select auth.uid()));
create or replace function public.pdf_studio_consume_credits(p_user_id uuid,p_amount integer,p_operation text,p_model text default null)
returns integer language plpgsql security definer set search_path='' as $$
declare remaining integer;
begin
 if p_amount is null or p_amount<1 or p_amount>100 then raise exception 'Invalid credit amount'; end if;
 if p_operation not in ('summarize','ask') then raise exception 'Invalid operation'; end if;
 update public.user_credits set credits=credits-p_amount,updated_at=now() where user_id=p_user_id and credits>=p_amount returning credits into remaining;
 if remaining is null then raise exception 'Insufficient credits'; end if;
 insert into public.credit_transactions(user_id,amount,transaction_type,description,reference_id) values(p_user_id,-p_amount,'usage','PDF Studio: '||p_operation,'pdf-studio');
 insert into public.pdf_studio_usage(user_id,operation,credits,model) values(p_user_id,p_operation,p_amount,p_model);
 return remaining;
end; $$;
revoke all on function public.pdf_studio_consume_credits(uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.pdf_studio_consume_credits(uuid,integer,text,text) to service_role;
create index if not exists pdf_studio_files_user_created_idx on public.pdf_studio_files(user_id,created_at desc);
create index if not exists pdf_studio_usage_user_created_idx on public.pdf_studio_usage(user_id,created_at desc);
