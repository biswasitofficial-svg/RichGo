begin;
alter table public.withdrawal_requests add column processing_fee numeric(12,2) not null default 0 check(processing_fee>=0 and processing_fee<=amount);
alter table public.withdrawal_requests add column account_type text check(account_type is null or account_type in ('personal','agent'));
alter table public.withdrawal_requests add column payout_currency text not null default 'USD' check(payout_currency in ('USD','BDT'));
alter table public.withdrawal_requests add column payout_rate numeric(12,4) not null default 1 check(payout_rate>0 and payout_rate<='1000000'::numeric);
alter table public.withdrawal_requests add column net_amount numeric(12,2) generated always as (amount-processing_fee) stored;
alter table public.withdrawal_requests add column payout_amount numeric(16,2) generated always as ((amount-processing_fee)*payout_rate) stored;
alter table public.withdrawal_requests add column request_thread_id uuid references public.inbox_threads(id) on delete set null;
create index richgo_withdrawal_thread_idx on public.withdrawal_requests(request_thread_id);
create or replace function private.richgo_request_withdrawal_v2(p_request_id uuid,p_amount numeric,p_payment_method text,p_account_number text,p_account_type text)
returns public.withdrawal_requests language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); w public.withdrawal_requests; account text:=trim(coalesce(p_account_number,'')); fee numeric(12,2); rate numeric(12,4); cur text; tid uuid; mode text:=nullif(p_account_type,'');
begin
 if uid is null or private.is_richgo_admin() then raise exception 'Creator authentication required' using errcode='42501';end if;
 if p_request_id is null or p_amount is null or p_amount<=0 or p_amount>9999999999.99 or p_amount<>round(p_amount,2) then raise exception 'Enter a valid withdrawal amount' using errcode='22023';end if;
 if p_payment_method is null or p_payment_method not in ('bkash','payoneer','swift') then raise exception 'Unsupported payment method' using errcode='22023';end if;
 if p_payment_method='bkash' then
  account:=regexp_replace(account,'[^0-9]','','g');
  if account like '8801%' then account:='0'||substring(account from 4);end if;
  if account !~ '^01[0-9]{9}$' or mode is null or mode not in ('personal','agent') then raise exception 'Enter a valid bKash number and account type' using errcode='22023';end if;
  fee:=round(p_amount*0.05,2);rate:=100;cur:='BDT';
 else
  if length(account)<5 or length(account)>120 then raise exception 'Enter valid international payment account details' using errcode='22023';end if;
  fee:=0;rate:=1;cur:='USD';mode:=null;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into w from public.withdrawal_requests where id=p_request_id;
 if found then
  if w.user_id<>uid or w.amount<>p_amount or w.payment_method<>p_payment_method or w.account_number<>account or w.account_type is distinct from mode then raise exception 'Request ID already used' using errcode='22023';end if;
  return w;
 end if;
 if p_amount>private.richgo_wallet_available_impl(uid) then raise exception 'Insufficient available balance' using errcode='22023';end if;
 insert into public.inbox_threads(user_id,subject,thread_type,created_by) values(uid,'Withdrawal request · $'||p_amount::text,'order',uid) returning id into tid;
 insert into public.withdrawal_requests(id,user_id,amount,currency,payment_method,account_number,account_type,processing_fee,payout_currency,payout_rate,status,request_thread_id) values(p_request_id,uid,p_amount,'USD',p_payment_method,account,mode,fee,cur,rate,'pending',tid) returning * into w;
 insert into public.inbox_messages(thread_id,sender_id,body) values(tid,uid,'Withdrawal requested. Gross: $'||w.amount::text||'; RichGo fee: $'||w.processing_fee::text||'; net payout: '||w.payout_currency||' '||w.payout_amount::text||'; method: '||w.payment_method||'. The request is pending admin review.');
 return w;
end $$;
revoke execute on function private.richgo_request_withdrawal_v2(uuid,numeric,text,text,text) from public,anon;
grant execute on function private.richgo_request_withdrawal_v2(uuid,numeric,text,text,text) to authenticated;
create or replace function public.richgo_request_withdrawal_v2(p_request_id uuid,p_amount numeric,p_payment_method text,p_account_number text,p_account_type text)
returns public.withdrawal_requests language sql security invoker set search_path='' as $$select private.richgo_request_withdrawal_v2(p_request_id,p_amount,p_payment_method,p_account_number,p_account_type)$$;
revoke execute on function public.richgo_request_withdrawal_v2(uuid,numeric,text,text,text) from public,anon;
grant execute on function public.richgo_request_withdrawal_v2(uuid,numeric,text,text,text) to authenticated;
-- Older cached clients cannot bypass the fee/account-type review.
create or replace function public.request_withdrawal(p_amount numeric,p_payment_method text,p_account_number text)
returns public.withdrawal_requests language plpgsql security invoker set search_path='' as $$
begin
 if p_payment_method='bkash' then raise exception 'Please reopen RichGo to select bKash account type and review the payout amount' using errcode='22023';end if;
 return private.richgo_request_withdrawal_adjusted(p_amount,p_payment_method,p_account_number);
end $$;
commit;