begin;
create table public.richgo_creator_highlights(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 featured_position integer not null check(featured_position between 1 and 1000000),
 reported_followers bigint not null check(reported_followers between 0 and 1000000000),
 reported_earnings_usd numeric(12,2) not null check(reported_earnings_usd>=0 and reported_earnings_usd<=1000000000),
 created_by uuid not null default auth.uid() references public.profiles(id),
 updated_at timestamptz not null default now()
);
alter table public.richgo_creator_highlights enable row level security;
revoke all on public.richgo_creator_highlights from public,anon,authenticated;
grant select(user_id,featured_position,reported_followers,reported_earnings_usd,updated_at) on public.richgo_creator_highlights to authenticated;
grant insert(user_id,featured_position,reported_followers,reported_earnings_usd),update(featured_position,reported_followers,reported_earnings_usd),delete on public.richgo_creator_highlights to authenticated;
create policy richgo_creator_highlights_read on public.richgo_creator_highlights for select to authenticated using(true);
create policy richgo_creator_highlights_admin_insert on public.richgo_creator_highlights for insert to authenticated with check((select private.is_richgo_admin()) and exists(select 1 from public.profiles p where p.id=user_id and p.role='user'));
create policy richgo_creator_highlights_admin_update on public.richgo_creator_highlights for update to authenticated using((select private.is_richgo_admin())) with check((select private.is_richgo_admin()));
create policy richgo_creator_highlights_admin_delete on public.richgo_creator_highlights for delete to authenticated using((select private.is_richgo_admin()));
create index richgo_creator_highlights_featured_idx on public.richgo_creator_highlights(featured_position);
create index richgo_creator_highlights_author_idx on public.richgo_creator_highlights(created_by);
create trigger richgo_creator_highlights_updated before update on public.richgo_creator_highlights for each row execute function public.set_updated_at();
commit;