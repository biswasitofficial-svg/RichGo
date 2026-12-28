-- One public-to-signed-in-creators announcement; no money or other records changed.
create table public.richgo_home_update (
  id boolean primary key default true check (id),
  title text not null default 'RichGo updates' check (char_length(title) between 1 and 48),
  body text not null default 'Need help? Chat with RichGo.' check (char_length(body) between 1 and 120),
  action text not null default 'inbox' check (action in ('inbox','tasks','wallet','none')),
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.richgo_home_update enable row level security;
revoke all on public.richgo_home_update from public, anon, authenticated;
grant select on public.richgo_home_update to authenticated;
grant update(title,body,action,enabled,updated_at) on public.richgo_home_update to authenticated;
create policy richgo_home_update_read on public.richgo_home_update for select to authenticated using (enabled or (select private.is_richgo_admin()));
create policy richgo_home_update_admin on public.richgo_home_update for update to authenticated using ((select private.is_richgo_admin())) with check ((select private.is_richgo_admin()));
insert into public.richgo_home_update (id) values (true);

-- Single small authenticated read; invoker applies all existing RLS.
-- uid is derived from the session, never an argument.
create function public.richgo_home_live_cards()
returns jsonb language sql stable security invoker set search_path = '' as $$
 with me as (select auth.uid() as uid where auth.uid() is not null),
  claimable as (
    select e.submission_id,e.amount
    from public.earnings e join public.submissions s on s.id=e.submission_id and s.user_id=e.user_id
    join me on e.user_id=me.uid
    where e.status='pending' and e.claim_required and e.currency='USD' and e.amount>0 and e.amount<'Infinity'::numeric and s.status='approved'
    order by e.created_at,e.id limit 1
  ),
  eligible as (
    select v.id,v.media_type,v.title,v.reward_amount
    from public.reference_videos v cross join me
    where v.status='published' and v.created_by<>me.uid and v.currency='USD'
    and v.reward_amount>=0.01 and v.reward_amount<'Infinity'::numeric
    and (not v.app_exclusive or exists(select 1 from public.richgo_install_bonus_claims b where b.user_id=me.uid and b.status='approved'))
    and not exists(select 1 from public.submissions s where s.user_id=me.uid and s.video_id=v.id)
  )
 select jsonb_build_object(
   'claim', (select jsonb_build_object('submission_id',submission_id,'amount',amount) from claimable),
   'pending', (select count(*) from public.submissions s where s.user_id=me.uid and s.status='pending'),
   'original_pending',(select count(*) from public.reference_videos v where v.created_by=me.uid and v.status='pending_review'),
   'earned_recreation',(select exists(select 1 from public.earnings e where e.user_id=me.uid and e.submission_id is not null and e.currency='USD' and e.status in ('available','paid') and e.amount>0)),
   'earned_photo',(select exists(select 1 from public.earnings e join public.submissions s on s.id=e.submission_id and s.user_id=e.user_id where e.user_id=me.uid and s.media_type='image' and e.currency='USD' and e.status in ('available','paid') and e.amount>0)),
   'balance',greatest(0,
    coalesce((select sum(e.amount) from public.earnings e where e.user_id=me.uid and e.status='available' and e.currency='USD'),0)
    - coalesce((select sum(w.amount) from public.withdrawal_requests w where w.user_id=me.uid and w.status in ('pending','processing','paid') and w.currency='USD'),0)
    - coalesce((select sum(a.amount) from public.richgo_wallet_adjustments a where a.user_id=me.uid and a.kind='debit'),0)),
   'withdraw_pending',(select count(*) from public.withdrawal_requests w where w.user_id=me.uid and w.status in ('pending','processing')),
   'bonus_status',(select b.status from public.richgo_install_bonus_claims b where b.user_id=me.uid),
   'video',(select jsonb_build_object('id',id,'title',title,'reward',reward_amount) from eligible where media_type='video' order by reward_amount desc,id limit 1),
   'photo',(select jsonb_build_object('id',id,'title',title,'reward',reward_amount) from eligible where media_type='image' order by reward_amount desc,id limit 1),
   'update',(select jsonb_build_object('title',title,'body',body,'action',action,'updated_at',updated_at) from public.richgo_home_update where id and enabled)
  ) from me;
$$;
revoke all on function public.richgo_home_live_cards() from public,anon;
grant execute on function public.richgo_home_live_cards() to authenticated;

-- The repository's historical social migration exists, but this table is absent
-- in the live project. Restore only the missing private watch-history relation.
create table public.video_history (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 video_id uuid not null references public.reference_videos(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_viewed_at timestamptz not null default now(),
 view_count integer not null default 1 check (view_count>0),
 unique(user_id,video_id)
);
create index video_history_user_viewed_idx on public.video_history(user_id,last_viewed_at desc,video_id);
alter table public.video_history enable row level security;
revoke all on public.video_history from public,anon,authenticated;
grant select,insert,update on public.video_history to authenticated;
create policy users_read_own_video_history on public.video_history for select to authenticated using (user_id=(select auth.uid()));
create policy users_insert_own_video_history on public.video_history for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from public.reference_videos v where v.id=video_id and v.status='published'));
create policy users_update_own_video_history on public.video_history for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()) and exists(select 1 from public.reference_videos v where v.id=video_id and v.status='published'));
