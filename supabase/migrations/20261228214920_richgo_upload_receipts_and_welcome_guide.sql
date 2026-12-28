create or replace function public.richgo_home_live_cards()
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
   'last_upload',(select jsonb_build_object('id',x.id,'title',x.title,'mode',x.mode,'media_type',x.media_type,'status',x.status,'created_at',x.created_at) from (
       select v.id,v.title,'original'::text as mode,v.media_type,v.status,v.created_at from public.reference_videos v where v.created_by=me.uid and v.source_submission_id is null and v.status in ('pending_review','published','rejected','archived')
       union all
       select s.id,coalesce(v.title,'Your recreation'),'recreation'::text,s.media_type,s.status,s.created_at from public.submissions s left join public.reference_videos v on v.id=s.video_id where s.user_id=me.uid
     ) x order by x.created_at desc,x.id desc limit 1),
   'update',(select jsonb_build_object('title',title,'body',body,'action',action,'updated_at',updated_at) from public.richgo_home_update where id and enabled)
  ) from me;
$$;
revoke all on function public.richgo_home_live_cards() from public,anon;
grant execute on function public.richgo_home_live_cards() to authenticated;

-- Align Storage's extension checks with the already-approved explicit v50 MIME list.
-- Preserve the existing user-folder, paid-task, and matching media-type requirements.
alter policy members_upload_own_reference_videos on storage.objects with check (
 bucket_id='reference-videos' and (storage.foldername(name))[1]=(select auth.uid())::text
 and lower(storage.extension(name))=any(array['mp4','m4v','webm','mov','3gp','3g2','ogv','ogg','mkv','mpeg','mpg','avi','wmv','jpg','jpeg','png','webp'])
);
alter policy users_upload_own_submission_files on storage.objects with check (
 bucket_id='submissions' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.reference_videos v where v.id::text=(storage.foldername(objects.name))[2] and v.status='published' and v.reward_amount>=0.01 and v.reward_amount<'Infinity'::numeric
 and ((v.media_type='video' and lower(storage.extension(objects.name))=any(array['mp4','m4v','webm','mov','3gp','3g2','ogv','ogg','mkv','mpeg','mpg','avi','wmv'])) or (v.media_type='image' and lower(storage.extension(objects.name))=any(array['jpg','jpeg','png','webp']))))
);

-- A single durable guide receipt per member; no arbitrary message or sender write.
create table public.richgo_welcome_guide_receipts (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.richgo_welcome_guide_receipts enable row level security;
revoke all on public.richgo_welcome_guide_receipts from public,anon,authenticated;
grant select,insert(user_id) on public.richgo_welcome_guide_receipts to authenticated;
create policy welcome_guide_read_own on public.richgo_welcome_guide_receipts for select to authenticated using (user_id=(select auth.uid()));
create policy welcome_guide_insert_own on public.richgo_welcome_guide_receipts for insert to authenticated with check (user_id=(select auth.uid()));
create function public.richgo_ensure_welcome_guide() returns timestamptz language plpgsql security invoker set search_path='' as $$
declare uid uuid:=auth.uid(); delivered timestamptz;
begin
 if uid is null then raise exception 'Authentication required'; end if;
 insert into public.richgo_welcome_guide_receipts(user_id) values(uid) on conflict(user_id) do nothing;
 select created_at into delivered from public.richgo_welcome_guide_receipts where user_id=uid;
 return delivered;
end;
$$;
revoke all on function public.richgo_ensure_welcome_guide() from public,anon;
grant execute on function public.richgo_ensure_welcome_guide() to authenticated;
