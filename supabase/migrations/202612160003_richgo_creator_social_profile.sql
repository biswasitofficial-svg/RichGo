-- Creator social layer: private watch history and follower relationships.
create table public.video_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.reference_videos(id) on delete cascade,
  last_viewed_at timestamptz not null default now(),
  view_count integer not null default 1 check (view_count > 0),
  unique (user_id, video_id)
);
create index video_history_user_viewed_idx on public.video_history(user_id, last_viewed_at desc);

create table public.user_follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index user_follows_following_idx on public.user_follows(following_id, created_at desc);

alter table public.video_history enable row level security;
alter table public.user_follows enable row level security;

create policy "users_read_own_video_history" on public.video_history
for select to authenticated using (user_id = (select auth.uid()));
create policy "users_insert_own_video_history" on public.video_history
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users_update_own_video_history" on public.video_history
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "users_read_related_follow_edges" on public.user_follows
for select to authenticated using (
  follower_id = (select auth.uid()) or following_id = (select auth.uid())
);
create policy "users_follow_as_self" on public.user_follows
for insert to authenticated with check (
  follower_id = (select auth.uid()) and following_id <> (select auth.uid())
);
create policy "users_unfollow_as_self" on public.user_follows
for delete to authenticated using (follower_id = (select auth.uid()));

grant select, insert, update on public.video_history to authenticated;
grant select, insert, delete on public.user_follows to authenticated;

create or replace function public.richgo_my_social_stats()
returns table (follower_count bigint, following_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  return query
    select
      (select count(*) from public.user_follows f where f.following_id = (select auth.uid())),
      (select count(*) from public.user_follows f where f.follower_id = (select auth.uid()));
end;
$$;
revoke all on function public.richgo_my_social_stats() from public, anon;
grant execute on function public.richgo_my_social_stats() to authenticated;
