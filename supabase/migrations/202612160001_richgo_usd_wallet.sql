-- RichGo USD-first wallet and reward currency.
-- Existing rows keep their recorded currency; only defaults and new records become USD.
alter table public.reference_videos alter column currency set default 'USD';
alter table public.earnings alter column currency set default 'USD';
alter table public.withdrawal_requests alter column currency set default 'USD';

create or replace function public.request_withdrawal(
  p_amount numeric,
  p_payment_method text,
  p_account_number text
)
returns public.withdrawal_requests
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_earned numeric(12,2);
  v_reserved numeric(12,2);
  v_request public.withdrawal_requests;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a valid withdrawal amount' using errcode = '22023';
  end if;
  if p_payment_method not in ('bkash','nagad','bank') then
    raise exception 'Unsupported payment method' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_account_number,''))) < 5 then
    raise exception 'Enter a valid payment account' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  select coalesce(sum(e.amount),0) into v_earned
  from public.earnings e
  where e.user_id = v_user and e.status = 'available' and e.currency = 'USD';

  select coalesce(sum(w.amount),0) into v_reserved
  from public.withdrawal_requests w
  where w.user_id = v_user and w.status in ('pending','processing','paid') and w.currency = 'USD';

  if p_amount > v_earned - v_reserved then
    raise exception 'Insufficient available balance' using errcode = '22023';
  end if;

  insert into public.withdrawal_requests
    (user_id, amount, currency, payment_method, account_number, status)
  values (v_user, p_amount, 'USD', p_payment_method, trim(p_account_number), 'pending')
  returning * into v_request;

  return v_request;
end;
$$;
revoke all on function public.request_withdrawal(numeric,text,text) from public, anon;
grant execute on function public.request_withdrawal(numeric,text,text) to authenticated;


-- Frontend capability check: withdrawals stay disabled until the USD schema/RPC is live.
create or replace function public.richgo_wallet_currency()
returns text
language sql
stable
set search_path = ''
as $$ select 'USD'::text $$;
revoke all on function public.richgo_wallet_currency() from public, anon;
grant execute on function public.richgo_wallet_currency() to authenticated;
