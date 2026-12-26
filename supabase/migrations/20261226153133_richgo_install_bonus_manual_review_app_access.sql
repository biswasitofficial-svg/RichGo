begin;
create table public.richgo_install_bonus_claims (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 thread_id uuid not null references public.inbox_threads(id) on delete restrict,
 reported_mode text not null default 'standalone_reported' check(reported_mode='standalone_reported'),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 requested_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references public.profiles(id),
 earning_id uuid unique references public.earnings(id),
 check ((status='pending' and reviewed_at is null and reviewed_by is null and earning_id is null) or
 (status='approved' and reviewed_at is not null and reviewed_by is not null and earning_id is not null) or
 (status='rejected' and reviewed_at is not null and reviewed_by is not null and earning_id is null))
);
alter table public.richgo_install_bonus_claims enable row level security;
revoke all on public.richgo_install_bonus_claims from public,anon,authenticated;
grant select on public.richgo_install_bonus_claims to authenticated;
create policy richgo_install_bonus_claims_read on public.richgo_install_bonus_claims for select to authenticated using (user_id=(select auth.uid()) or (select private.is_richgo_admin()));
create index richgo_install_bonus_status_idx on public.richgo_install_bonus_claims(status,requested_at desc);
create or replace function private.richgo_request_install_bonus()
returns public.richgo_install_bonus_claims language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); claim public.richgo_install_bonus_claims; tid uuid;
begin
 if uid is null or private.is_richgo_admin() or not exists (select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)) then
   raise exception 'A verified creator account is required' using errcode='42501';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,17));
 select * into claim from public.richgo_install_bonus_claims where user_id=uid;
 if found then return claim; end if;
 select id into tid from public.inbox_threads where user_id=uid and thread_type='support' order by updated_at desc limit 1;
 if tid is null then
   insert into public.inbox_threads(user_id,subject,thread_type,created_by) values(uid,'Install bonus · app mode reported','support',uid) returning id into tid;
 end if;
 insert into public.richgo_install_bonus_claims(user_id,thread_id) values(uid,tid) returning * into claim;
 insert into public.inbox_messages(thread_id,sender_id,body) values(tid,uid,'I installed RichGo and would like to claim the $1 install bonus. Source: installed app mode (client-reported; please verify).');
 update public.inbox_threads set updated_at=now() where id=tid;
 return claim;
end $$;
revoke execute on function private.richgo_request_install_bonus() from public,anon;
grant execute on function private.richgo_request_install_bonus() to authenticated;
create or replace function public.richgo_request_install_bonus()
returns public.richgo_install_bonus_claims language sql security invoker set search_path='' as $$ select private.richgo_request_install_bonus() $$;
revoke execute on function public.richgo_request_install_bonus() from public,anon;
grant execute on function public.richgo_request_install_bonus() to authenticated;
create or replace function private.richgo_review_install_bonus(p_user_id uuid,p_approve boolean)
returns public.richgo_install_bonus_claims language plpgsql security definer set search_path='' as $$
declare reviewer uuid := auth.uid(); claim public.richgo_install_bonus_claims; eid uuid;
begin
 if reviewer is null or not private.is_richgo_admin() or reviewer=p_user_id or p_approve is null then raise exception 'Admin review required' using errcode='42501'; end if;
 select * into claim from public.richgo_install_bonus_claims where user_id=p_user_id for update;
 if not found then raise exception 'Claim not found' using errcode='22023'; end if;
 if claim.status<>'pending' then return claim; end if;
 if p_approve then
   perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
   insert into public.earnings(user_id,submission_id,amount,currency,status,description,created_by)
   values(p_user_id,null,1.00,'USD','available','RichGo install bonus',reviewer) returning id into eid;
 end if;
 update public.richgo_install_bonus_claims set status=case when p_approve then 'approved' else 'rejected' end, reviewed_at=now(),reviewed_by=reviewer,earning_id=eid where user_id=p_user_id returning * into claim;
 insert into public.inbox_messages(thread_id,sender_id,body) values(claim.thread_id,reviewer,case when p_approve then 'Your $1 RichGo install bonus has been approved and credited to your wallet.' else 'Your install bonus request was not approved. Please contact RichGo for details.' end);
 update public.inbox_threads set updated_at=now() where id=claim.thread_id;
 return claim;
end $$;
revoke execute on function private.richgo_review_install_bonus(uuid,boolean) from public,anon;
grant execute on function private.richgo_review_install_bonus(uuid,boolean) to authenticated;
create or replace function public.richgo_review_install_bonus(p_user_id uuid,p_approve boolean)
returns public.richgo_install_bonus_claims language sql security invoker set search_path='' as $$ select private.richgo_review_install_bonus(p_user_id,p_approve) $$;
revoke execute on function public.richgo_review_install_bonus(uuid,boolean) from public,anon;
grant execute on function public.richgo_review_install_bonus(uuid,boolean) to authenticated;
create or replace function private.richgo_has_install_bonus_access()
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.richgo_install_bonus_claims c where c.user_id=auth.uid() and c.status='approved')
$$;
revoke execute on function private.richgo_has_install_bonus_access() from public,anon;
grant execute on function private.richgo_has_install_bonus_access() to authenticated;
alter table public.reference_videos add column app_exclusive boolean not null default false;
alter table public.reference_videos add constraint richgo_exclusive_reward_positive check (not app_exclusive or (reward_amount>=0.01 and reward_amount<'Infinity'::numeric));
create policy richgo_app_exclusive_read_guard on public.reference_videos as restrictive for select to authenticated using (not app_exclusive or (select private.is_richgo_admin()) or (select private.richgo_has_install_bonus_access()));
create policy richgo_app_exclusive_insert_guard on public.reference_videos as restrictive for insert to authenticated with check (not app_exclusive or (select private.is_richgo_admin()));
create policy richgo_app_exclusive_update_guard on public.reference_videos as restrictive for update to authenticated using (not app_exclusive or (select private.is_richgo_admin())) with check (not app_exclusive or (select private.is_richgo_admin()));
-- Allow explicit free admin posts while preserving paid-submission and exclusive-task checks.
alter policy richgo_admin_paid_task_insert_guard on public.reference_videos with check (not (select private.is_richgo_admin()) or status<>'published' or (reward_amount>=0 and reward_amount<'Infinity'::numeric));
alter policy richgo_admin_paid_task_update_guard on public.reference_videos using (true) with check (not (select private.is_richgo_admin()) or status<>'published' or (reward_amount>=0 and reward_amount<'Infinity'::numeric));
commit;