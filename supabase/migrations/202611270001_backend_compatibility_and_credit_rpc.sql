-- KavisMart backend compatibility and credit RPC repair
-- Safe, additive migration for the two project schemas previously used in this repo.
-- Review the live schema and take a Supabase backup before applying.
begin;

do $$
begin
  if to_regclass('public.projects') is null then
    raise exception 'public.projects does not exist; apply the approved KavisMart base migration first';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='projects' and column_name='user_id'
  ) then
    raise exception 'public.projects.user_id is missing; stop and reconcile the live schema before applying';
  end if;
end $$;

-- Studio cloud-save expects title, app_key, content and updated_at.
-- The older backend V1 migration created "name" instead of "title".
alter table public.projects add column if not exists title text;
alter table public.projects add column if not exists app_key text default 'studio';
alter table public.projects add column if not exists content jsonb default '{}'::jsonb;
alter table public.projects add column if not exists updated_at timestamptz default now();

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='projects' and column_name='name'
  ) then
    execute $q$
      update public.projects
      set title = coalesce(nullif(btrim(title), ''), nullif(btrim(name), ''), 'Untitled project')
      where title is null or btrim(title) = ''
    $q$;
  else
    update public.projects
    set title = 'Untitled project'
    where title is null or btrim(title) = '';
  end if;
end $$;

update public.projects set app_key='studio' where app_key is null or btrim(app_key)='';
update public.projects set content='{}'::jsonb where content is null;
update public.projects set updated_at=now() where updated_at is null;
alter table public.projects alter column title set default 'Untitled project';
alter table public.projects alter column title set not null;
alter table public.projects alter column app_key set default 'studio';
alter table public.projects alter column app_key set not null;
alter table public.projects alter column content set default '{}'::jsonb;
alter table public.projects alter column content set not null;
alter table public.projects alter column updated_at set default now();
alter table public.projects alter column updated_at set not null;

create index if not exists projects_user_app_updated_idx
  on public.projects(user_id, app_key, updated_at desc);

alter table public.projects enable row level security;
drop policy if exists "km_projects_select_own_v1" on public.projects;
drop policy if exists "km_projects_insert_own_v1" on public.projects;
drop policy if exists "km_projects_update_own_v1" on public.projects;
drop policy if exists "km_projects_delete_own_v1" on public.projects;

create policy "km_projects_select_own_v1" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "km_projects_insert_own_v1" on public.projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "km_projects_update_own_v1" on public.projects
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "km_projects_delete_own_v1" on public.projects
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.projects to authenticated;
revoke all on public.projects from anon;

-- The old consume_credits function was SECURITY INVOKER, but browser users have
-- neither UPDATE permission nor an UPDATE RLS policy on user_credits. It therefore
-- cannot debit credits. This narrow SECURITY DEFINER RPC performs only an atomic
-- debit for auth.uid() and records the matching ledger entry.
do $$
begin
  if to_regclass('public.user_credits') is null
     or to_regclass('public.credit_transactions') is null then
    raise notice 'Credit tables are absent; project compatibility was applied, credit RPC was not changed';
  end if;
end $$;

do $$
begin
  if to_regclass('public.user_credits') is not null
     and to_regclass('public.credit_transactions') is not null then
    execute $fn$
      create or replace function public.consume_credits(
        p_amount integer,
        p_description text default null,
        p_reference_id text default null
      )
      returns integer
      language plpgsql
      security definer
      set search_path = ''
      as $body$
      declare
        v_user_id uuid;
        v_balance integer;
      begin
        v_user_id := auth.uid();
        if v_user_id is null then
          raise exception 'Authentication required' using errcode = '28000';
        end if;
        if p_amount is null or p_amount <= 0 or p_amount > 100000 then
          raise exception 'Invalid credit amount' using errcode = '22023';
        end if;

        update public.user_credits
          set credits = credits - p_amount, updated_at = now()
          where user_id = v_user_id and credits >= p_amount
          returning credits into v_balance;

        if v_balance is null then
          raise exception 'Insufficient credits or credit account missing' using errcode = 'P0001';
        end if;

        insert into public.credit_transactions(
          user_id, amount, transaction_type, description, reference_id
        ) values (
          v_user_id, -p_amount, 'usage', p_description, p_reference_id
        );

        return v_balance;
      end;
      $body$;
    $fn$;

    revoke all on function public.consume_credits(integer,text,text) from public;
    revoke all on function public.consume_credits(integer,text,text) from anon;
    grant execute on function public.consume_credits(integer,text,text) to authenticated;
  end if;
end $$;

commit;

-- Post-apply verification:
-- 1. Confirm projects has title, app_key, content (jsonb), updated_at and user_id.
-- 2. Inspect ALL projects policies; remove any legacy permissive policy that grants
--    cross-user access. PostgreSQL permissive policies are OR-combined.
-- 3. Test cloud save/load with two authenticated users and one signed-out session.
-- 4. Test consume_credits as an authenticated user with sufficient and insufficient
--    balances; verify one ledger row per successful debit and no debit on failure.
