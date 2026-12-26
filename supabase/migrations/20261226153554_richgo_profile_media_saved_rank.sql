-- Owner-private profile media and bookmarks; expose only the caller's real rank.
-- Apply only to the RichGo project after the owner confirms the target.
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists cover_path text;
alter table public.profiles add constraint richgo_avatar_path_owned check (avatar_path is null or avatar_path like id::text || '/avatar/%');
alter table public.profiles add constraint richgo_cover_path_owned check (cover_path is null or cover_path like id::text || '/cover/%');
grant update (avatar_path,cover_path) on public.profiles to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('profile-media','profile-media',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
do $$ begin
  if exists(select 1 from storage.buckets where id='profile-media' and public) then
    raise exception 'Existing profile-media bucket is public; review it before continuing';
  end if;
end $$;

create policy "richgo_profile_media_read_own" on storage.objects for select to authenticated
using (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "richgo_profile_media_insert_own" on storage.objects for insert to authenticated
with check (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text
  and (storage.foldername(name))[2] in ('avatar','cover')
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'));
create policy "richgo_profile_media_delete_own" on storage.objects for delete to authenticated
using (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);

create table public.profile_saved_videos (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.reference_videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,video_id)
);
create index profile_saved_videos_user_created_idx on public.profile_saved_videos(user_id,created_at desc);
alter table public.profile_saved_videos enable row level security;
revoke all on public.profile_saved_videos from public,anon;
grant select,insert,delete on public.profile_saved_videos to authenticated;
create policy "richgo_saved_read_own" on public.profile_saved_videos for select to authenticated
using (user_id=(select auth.uid()));
create policy "richgo_saved_insert_own" on public.profile_saved_videos for insert to authenticated
with check (user_id=(select auth.uid()) and exists (
  select 1 from public.reference_videos v where v.id=video_id and v.status='published'
));
create policy "richgo_saved_delete_own" on public.profile_saved_videos for delete to authenticated
using (user_id=(select auth.uid()));

-- Earnings are private per account. The private helper returns only the caller's
-- rank and the number of earning creators, never another account's balance.
create or replace function private.richgo_my_rank_impl()
returns table(rank_position bigint, ranked_creators bigint)
language plpgsql stable security definer set search_path=''
as $$
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='28000'; end if;
  return query
  with totals as (
    select e.user_id, sum(e.amount) as total
    from public.earnings e join public.profiles p on p.id=e.user_id
    where e.currency='USD' and e.status in ('available','paid') and p.role='user'
    group by e.user_id having sum(e.amount)>0
  ), ranks as (
    select user_id, rank() over(order by total desc) as position from totals
  )
  select (select position from ranks where user_id=(select auth.uid())),
         (select count(*) from ranks);
end;
$$;
revoke all on function private.richgo_my_rank_impl() from public,anon;
grant execute on function private.richgo_my_rank_impl() to authenticated;
create or replace function public.richgo_my_rank()
returns table(rank_position bigint,ranked_creators bigint)
language sql stable security invoker set search_path=''
as $$ select * from private.richgo_my_rank_impl(); $$;
revoke all on function public.richgo_my_rank() from public,anon;
grant execute on function public.richgo_my_rank() to authenticated;

-- Existing publisher supports photos in addition to video. Preserve existing
-- bucket MIME types and append image support; user-owned zero-reward photos
-- cannot become official earning tasks through client-side writes.
update storage.buckets set allowed_mime_types = (
  select array_agg(distinct mime) from unnest(coalesce(allowed_mime_types,array[]::text[]) ||
    array['video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp']) mime
) where id='reference-videos' and allowed_mime_types is not null;
create policy "richgo_members_publish_own_original_images" on public.reference_videos
for insert to authenticated with check (
  created_by=(select auth.uid()) and status='published' and reward_amount=0 and media_type='image'
  and storage_path like (select auth.uid())::text || '/%' and coalesce(external_video_url,'')=''
);
create policy "richgo_members_upload_own_reference_images" on storage.objects
for insert to authenticated with check (
  bucket_id='reference-videos' and (storage.foldername(name))[1]=(select auth.uid())::text
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
);
create policy "richgo_members_delete_unpublished_own_reference_images" on storage.objects
for delete to authenticated using (
  bucket_id='reference-videos' and (storage.foldername(name))[1]=(select auth.uid())::text
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
  and not exists(select 1 from public.reference_videos v where v.storage_path=name)
);
