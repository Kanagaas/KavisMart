-- KavisMart AI credit refund safety.
-- Additive only: no existing balances, ledger rows, or customer records are rewritten.
-- Apply only after reviewing against the live schema and testing on a Supabase branch.
begin;

create unique index if not exists credit_transactions_one_refund_per_usage
  on public.credit_transactions(user_id, reference_id)
  where transaction_type = 'refund' and reference_id is not null;

create or replace function public.refund_credits(
  p_amount integer,
  p_description text default null,
  p_reference_id text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_usage_amount integer;
  v_refund_id uuid;
  v_balance integer;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000 then
    raise exception 'Invalid refund amount' using errcode = '22023';
  end if;
  if p_reference_id is null or length(btrim(p_reference_id)) = 0 then
    raise exception 'Refund reference is required' using errcode = '22023';
  end if;

  select amount into v_usage_amount
    from public.credit_transactions
    where user_id = v_user_id
      and transaction_type = 'usage'
      and reference_id = p_reference_id
    order by created_at desc
    limit 1;

  if v_usage_amount is null or v_usage_amount <> -p_amount then
    raise exception 'Matching credit usage transaction not found' using errcode = 'P0001';
  end if;

  insert into public.credit_transactions(
    user_id, amount, transaction_type, description, reference_id
  ) values (
    v_user_id, p_amount, 'refund', coalesce(p_description, 'AI generation refund'), p_reference_id
  )
  on conflict (user_id, reference_id)
    where transaction_type = 'refund' and reference_id is not null
  do nothing
  returning id into v_refund_id;

  if v_refund_id is not null then
    update public.user_credits
      set credits = credits + p_amount, updated_at = now()
      where user_id = v_user_id
      returning credits into v_balance;
    if v_balance is null then
      raise exception 'Credit account missing' using errcode = 'P0001';
    end if;
  else
    select credits into v_balance
      from public.user_credits
      where user_id = v_user_id;
    if v_balance is null then
      raise exception 'Credit account missing' using errcode = 'P0001';
    end if;
  end if;

  return v_balance;
end;
$$;

revoke all on function public.refund_credits(integer,text,text) from public;
revoke all on function public.refund_credits(integer,text,text) from anon;
grant execute on function public.refund_credits(integer,text,text) to authenticated;

commit;

-- Verification: confirm function is SECURITY DEFINER with an empty search_path,
-- anon/public cannot execute it, authenticated can execute it, and the partial
-- unique index exists. Test successful refund and duplicate refund with test users.
