begin;
create or replace function private.richgo_admin_review_withdrawal(p_request_id uuid,p_status text,p_note text)
returns public.withdrawal_requests language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); w public.withdrawal_requests; msg text;
begin
 if a is null or not private.is_richgo_admin() then raise exception 'Admin access required' using errcode='42501';end if;
 if p_status is null or p_status not in ('processing','paid','rejected') then raise exception 'Invalid withdrawal status' using errcode='22023';end if;
 select * into w from public.withdrawal_requests where id=p_request_id for update;
 if not found then raise exception 'Withdrawal not found' using errcode='22023';end if;
 if w.user_id=a then raise exception 'Cannot review own withdrawal' using errcode='42501';end if;
 if w.status=p_status then return w;end if;
 if w.status in ('paid','rejected') then raise exception 'Withdrawal already closed' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(w.user_id::text,0));
 update public.withdrawal_requests set status=p_status,processed_by=a,admin_note=left(coalesce(p_note,''),2000),processed_at=case when p_status in ('paid','rejected') then now() else null end where id=p_request_id returning * into w;
 msg:=case when p_status='paid' then 'Payment marked paid by RichGo: '||w.payout_currency||' '||w.payout_amount::text||'.' when p_status='rejected' then 'Withdrawal cancelled. $'||w.amount::text||' is available in your wallet again.' else 'Your request is being processed by RichGo.' end;
 if w.request_thread_id is not null then insert into public.inbox_messages(thread_id,sender_id,body) values(w.request_thread_id,a,msg);update public.inbox_threads set updated_at=now() where id=w.request_thread_id;end if;
 return w;
end $$;
revoke execute on function private.richgo_admin_review_withdrawal(uuid,text,text) from public,anon;
grant execute on function private.richgo_admin_review_withdrawal(uuid,text,text) to authenticated;
create or replace function public.richgo_admin_review_withdrawal(p_request_id uuid,p_status text,p_note text)
returns public.withdrawal_requests language sql security invoker set search_path='' as $$select private.richgo_admin_review_withdrawal(p_request_id,p_status,p_note)$$;
revoke execute on function public.richgo_admin_review_withdrawal(uuid,text,text) from public,anon;
grant execute on function public.richgo_admin_review_withdrawal(uuid,text,text) to authenticated;
commit;