begin;
create table public.richgo_wallet_adjustments(
 id uuid primary key,
 user_id uuid not null references public.profiles(id) on delete restrict,
 kind text not null check(kind in ('bonus','credit','debit')),
 amount numeric(12,2) not null check(amount>0 and amount<=1000),
 reason text not null check(length(trim(reason)) between 3 and 200),
 earning_id uuid unique references public.earnings(id),
 created_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now(),
 check((kind='debit' and earning_id is null) or (kind in ('bonus','credit') and earning_id is not null))
);
alter table public.richgo_wallet_adjustments enable row level security;
revoke all on public.richgo_wallet_adjustments from public,anon,authenticated;
grant select(id,user_id,kind,amount,reason,earning_id,created_at) on public.richgo_wallet_adjustments to authenticated;
create policy richgo_wallet_adjustments_read on public.richgo_wallet_adjustments for select to authenticated using(user_id=(select auth.uid()) or (select private.is_richgo_admin()));
create index richgo_wallet_adjustments_user_idx on public.richgo_wallet_adjustments(user_id,created_at desc);
create index richgo_wallet_adjustments_author_idx on public.richgo_wallet_adjustments(created_by);
create or replace function private.richgo_wallet_available_impl(p_user_id uuid) returns numeric language sql stable security invoker set search_path='' as $$
 select coalesce((select sum(e.amount) from public.earnings e where e.user_id=p_user_id and e.status='available' and e.currency='USD'),0)
 -coalesce((select sum(w.amount) from public.withdrawal_requests w where w.user_id=p_user_id and w.status in ('pending','processing','paid') and w.currency='USD'),0)
 -coalesce((select sum(a.amount) from public.richgo_wallet_adjustments a where a.user_id=p_user_id and a.kind='debit'),0)
$$;
revoke all on function private.richgo_wallet_available_impl(uuid) from public,anon,authenticated;
create or replace function private.richgo_admin_adjust_wallet(p_operation_id uuid,p_user_id uuid,p_kind text,p_amount numeric,p_reason text)
returns public.richgo_wallet_adjustments language plpgsql security definer set search_path='' as $$
declare reviewer uuid:=auth.uid(); a public.richgo_wallet_adjustments; eid uuid; reason_text text:=trim(coalesce(p_reason,''));
begin
 if reviewer is null or not private.is_richgo_admin() or reviewer=p_user_id or not exists(select 1 from public.profiles p where p.id=p_user_id and p.role='user') then raise exception 'Admin and creator account required' using errcode='42501'; end if;
 if p_operation_id is null or p_kind is null or p_kind not in ('bonus','credit','debit') or p_amount is null or p_amount<=0 or p_amount>1000 or p_amount<>round(p_amount,2) or length(reason_text) not between 3 and 200 then raise exception 'Invalid adjustment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
 select * into a from public.richgo_wallet_adjustments where id=p_operation_id;
 if found then
   if a.user_id<>p_user_id or a.kind<>p_kind or a.amount<>p_amount or a.reason<>reason_text or a.created_by<>reviewer then raise exception 'Operation ID already used' using errcode='22023';end if;
   return a;
 end if;
 if p_kind='debit' then
   if p_amount>private.richgo_wallet_available_impl(p_user_id) then raise exception 'Deduction exceeds available balance' using errcode='22023';end if;
 else
   insert into public.earnings(user_id,submission_id,amount,currency,status,description,created_by,claim_required)
   values(p_user_id,null,p_amount,'USD','available',case when p_kind='bonus' then 'Admin bonus: ' else 'Admin credit: ' end||reason_text,reviewer,false) returning id into eid;
 end if;
 insert into public.richgo_wallet_adjustments(id,user_id,kind,amount,reason,earning_id,created_by) values(p_operation_id,p_user_id,p_kind,p_amount,reason_text,eid,reviewer) returning * into a;
 return a;
end $$;
revoke execute on function private.richgo_admin_adjust_wallet(uuid,uuid,text,numeric,text) from public,anon;
grant execute on function private.richgo_admin_adjust_wallet(uuid,uuid,text,numeric,text) to authenticated;
create or replace function public.richgo_admin_adjust_wallet(p_operation_id uuid,p_user_id uuid,p_kind text,p_amount numeric,p_reason text)
returns public.richgo_wallet_adjustments language sql security invoker set search_path='' as $$select private.richgo_admin_adjust_wallet(p_operation_id,p_user_id,p_kind,p_amount,p_reason)$$;
revoke execute on function public.richgo_admin_adjust_wallet(uuid,uuid,text,numeric,text) from public,anon;
grant execute on function public.richgo_admin_adjust_wallet(uuid,uuid,text,numeric,text) to authenticated;
create or replace function private.richgo_request_withdrawal_adjusted(p_amount numeric,p_payment_method text,p_account_number text)
returns public.withdrawal_requests language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_request public.withdrawal_requests;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
 if p_amount is null or p_amount<=0 or p_amount>9999999999.99 or p_amount<>round(p_amount,2) then raise exception 'Enter a valid withdrawal amount' using errcode='22023';end if;
 if p_payment_method not in ('bkash','nagad','bank','payoneer','swift') or p_payment_method is null then raise exception 'Unsupported payment method' using errcode='22023';end if;
 if length(trim(coalesce(p_account_number,'')))<5 then raise exception 'Enter valid payment account details' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 if p_amount>private.richgo_wallet_available_impl(v_user) then raise exception 'Insufficient available balance' using errcode='22023';end if;
 insert into public.withdrawal_requests(user_id,amount,currency,payment_method,account_number,status) values(v_user,p_amount,'USD',p_payment_method,trim(p_account_number),'pending') returning * into v_request;
 return v_request;
end $$;
revoke execute on function private.richgo_request_withdrawal_adjusted(numeric,text,text) from public,anon;
grant execute on function private.richgo_request_withdrawal_adjusted(numeric,text,text) to authenticated;
create or replace function public.request_withdrawal(p_amount numeric,p_payment_method text,p_account_number text)
returns public.withdrawal_requests language sql security invoker set search_path='' as $$select private.richgo_request_withdrawal_adjusted(p_amount,p_payment_method,p_account_number)$$;
revoke execute on function public.request_withdrawal(numeric,text,text) from public,anon;
grant execute on function public.request_withdrawal(numeric,text,text) to authenticated;
create table public.richgo_creator_admin_targets(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 follower_target bigint not null check(follower_target between 0 and 1000000000),
 updated_at timestamptz not null default now()
);
alter table public.richgo_creator_admin_targets enable row level security;
revoke all on public.richgo_creator_admin_targets from public,anon,authenticated;
grant select,insert,update,delete on public.richgo_creator_admin_targets to authenticated;
create policy richgo_creator_admin_targets_admin on public.richgo_creator_admin_targets for all to authenticated using((select private.is_richgo_admin())) with check((select private.is_richgo_admin()) and exists(select 1 from public.profiles p where p.id=user_id and p.role='user'));
create trigger richgo_creator_admin_targets_updated before update on public.richgo_creator_admin_targets for each row execute function public.set_updated_at();
commit;