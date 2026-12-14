create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reference_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  instructions text not null default '',
  storage_path text,
  external_video_url text,
  thumbnail_path text,
  reward_amount numeric(12,2) not null default 0 check (reward_amount >= 0),
  currency text not null default 'BDT',
  max_submissions integer not null default 1 check (max_submissions > 0),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.reference_videos(id),
  submitted_path text,
  submitted_url text,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected','revision_requested')),
  reviewer_note text not null default '',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (submitted_path is not null or submitted_url is not null)
);

create index submissions_user_created_idx on public.submissions(user_id, created_at desc);
create index submissions_status_created_idx on public.submissions(status, created_at desc);
create unique index submissions_user_video_once_idx on public.submissions(user_id, video_id);

create table public.earnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  submission_id uuid unique references public.submissions(id),
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'BDT',
  status text not null default 'available' check (status in ('pending','available','paid','reversed')),
  description text not null default 'Approved video recreation',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index earnings_user_created_idx on public.earnings(user_id, created_at desc);

create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'BDT',
  payment_method text not null check (payment_method in ('bkash','nagad','bank')),
  account_number text not null,
  status text not null default 'pending' check (status in ('pending','processing','paid','rejected')),
  admin_note text not null default '',
  processed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index withdrawals_user_created_idx on public.withdrawal_requests(user_id, created_at desc);
create index withdrawals_status_created_idx on public.withdrawal_requests(status, created_at desc);

create or replace function public.is_richgo_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function public.is_richgo_admin() from public;
grant execute on function public.is_richgo_admin() to authenticated;

create or replace function public.handle_richgo_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name',''),
    new.raw_user_meta_data ->> 'avatar_url'
  ) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_richgo
after insert on auth.users
for each row execute procedure public.handle_richgo_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
create trigger reference_videos_updated_at before update on public.reference_videos for each row execute procedure public.set_updated_at();
create trigger submissions_updated_at before update on public.submissions for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.reference_videos enable row level security;
alter table public.submissions enable row level security;
alter table public.earnings enable row level security;
alter table public.withdrawal_requests enable row level security;

create policy "profiles_read_self_or_admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select public.is_richgo_admin()));
create policy "profiles_update_self_or_admin" on public.profiles
for update to authenticated using (id = (select auth.uid()) or (select public.is_richgo_admin()))
with check (id = (select auth.uid()) or (select public.is_richgo_admin()));

create policy "published_videos_read" on public.reference_videos
for select to authenticated using (status = 'published' or (select public.is_richgo_admin()));
create policy "admins_manage_videos" on public.reference_videos
for all to authenticated using ((select public.is_richgo_admin()))
with check ((select public.is_richgo_admin()));

create policy "users_read_own_submissions_or_admin" on public.submissions
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_richgo_admin()));
create policy "users_create_own_submissions" on public.submissions
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'pending'
  and reviewed_by is null and reviewed_at is null
  and exists (select 1 from public.reference_videos v where v.id = video_id and v.status = 'published')
);
create policy "admins_manage_submissions" on public.submissions
for all to authenticated using ((select public.is_richgo_admin()))
with check ((select public.is_richgo_admin()));

create policy "users_read_own_earnings_or_admin" on public.earnings
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_richgo_admin()));
create policy "admins_manage_earnings" on public.earnings
for all to authenticated using ((select public.is_richgo_admin()))
with check ((select public.is_richgo_admin()));

create policy "users_read_own_withdrawals_or_admin" on public.withdrawal_requests
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_richgo_admin()));
create policy "users_create_own_withdrawals" on public.withdrawal_requests
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'pending'
  and processed_by is null and processed_at is null
);
create policy "admins_manage_withdrawals" on public.withdrawal_requests
for all to authenticated using ((select public.is_richgo_admin()))
with check ((select public.is_richgo_admin()));

grant usage on schema public to authenticated;
grant select on public.profiles, public.reference_videos, public.submissions, public.earnings, public.withdrawal_requests to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant insert (user_id, video_id, submitted_path, submitted_url, note) on public.submissions to authenticated;
grant insert (user_id, amount, currency, payment_method, account_number) on public.withdrawal_requests to authenticated;
grant insert, update, delete on public.reference_videos, public.submissions, public.earnings, public.withdrawal_requests to authenticated;
grant update on public.profiles to authenticated;
grant all on public.profiles, public.reference_videos, public.submissions, public.earnings, public.withdrawal_requests to service_role;

alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('reference-videos','reference-videos',false,1073741824,array['video/mp4','video/webm','video/quicktime']),
  ('submissions','submissions',false,1073741824,array['video/mp4','video/webm','video/quicktime']),
  ('thumbnails','thumbnails',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "authenticated_read_reference_assets" on storage.objects
for select to authenticated using (
  bucket_id in ('reference-videos','thumbnails')
  and (
    (select public.is_richgo_admin())
    or exists (select 1 from public.reference_videos v where v.storage_path = name and v.status = 'published')
    or exists (select 1 from public.reference_videos v where v.thumbnail_path = name and v.status = 'published')
  )
);
create policy "admins_upload_reference_assets" on storage.objects
for insert to authenticated with check (
  bucket_id in ('reference-videos','thumbnails') and (select public.is_richgo_admin())
);
create policy "admins_update_reference_assets" on storage.objects
for update to authenticated using (
  bucket_id in ('reference-videos','thumbnails') and (select public.is_richgo_admin())
) with check (
  bucket_id in ('reference-videos','thumbnails') and (select public.is_richgo_admin())
);
create policy "admins_delete_reference_assets" on storage.objects
for delete to authenticated using (
  bucket_id in ('reference-videos','thumbnails') and (select public.is_richgo_admin())
);

create policy "users_upload_own_submission_files" on storage.objects
for insert to authenticated with check (
  bucket_id = 'submissions' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "users_read_own_submission_files_or_admin" on storage.objects
for select to authenticated using (
  bucket_id = 'submissions'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_richgo_admin()))
);
create policy "users_delete_own_unsubmitted_files_or_admin" on storage.objects
for delete to authenticated using (
  bucket_id = 'submissions'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_richgo_admin()))
);
create policy "admins_manage_thumbnail_files" on storage.objects
for all to authenticated using (
  bucket_id = 'thumbnails' and (select public.is_richgo_admin())
) with check (
  bucket_id = 'thumbnails' and (select public.is_richgo_admin())
);
