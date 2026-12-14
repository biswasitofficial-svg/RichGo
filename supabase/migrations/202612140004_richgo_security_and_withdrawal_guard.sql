create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.is_richgo_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select p.role = 'admin' from public.profiles p
    where p.id = (select auth.uid())
  ), false);
$$;
revoke all on function private.is_richgo_admin() from public, anon;
grant execute on function private.is_richgo_admin() to authenticated, service_role;

drop policy if exists "profiles_read_self_or_admin" on public.profiles;
drop policy if exists "profiles_update_self_or_admin" on public.profiles;
drop policy if exists "published_videos_read" on public.reference_videos;
drop policy if exists "admins_manage_videos" on public.reference_videos;
drop policy if exists "users_read_own_submissions_or_admin" on public.submissions;
drop policy if exists "users_create_own_submissions" on public.submissions;
drop policy if exists "admins_manage_submissions" on public.submissions;
drop policy if exists "users_read_own_earnings_or_admin" on public.earnings;
drop policy if exists "admins_manage_earnings" on public.earnings;
drop policy if exists "users_read_own_withdrawals_or_admin" on public.withdrawal_requests;
drop policy if exists "users_create_own_withdrawals" on public.withdrawal_requests;
drop policy if exists "admins_manage_withdrawals" on public.withdrawal_requests;

create policy "profiles_read_self_or_admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select private.is_richgo_admin()));
create policy "profiles_update_self_or_admin" on public.profiles
for update to authenticated using (id = (select auth.uid()) or (select private.is_richgo_admin()))
with check (id = (select auth.uid()) or (select private.is_richgo_admin()));

create policy "published_videos_read" on public.reference_videos
for select to authenticated using (status = 'published' or (select private.is_richgo_admin()));
create policy "admins_manage_videos" on public.reference_videos
for all to authenticated using ((select private.is_richgo_admin()))
with check ((select private.is_richgo_admin()));

create policy "users_read_own_submissions_or_admin" on public.submissions
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_richgo_admin()));
create policy "users_create_own_submissions" on public.submissions
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'pending'
  and reviewed_by is null and reviewed_at is null
  and exists (select 1 from public.reference_videos v where v.id = video_id and v.status = 'published')
);
create policy "admins_manage_submissions" on public.submissions
for all to authenticated using ((select private.is_richgo_admin()))
with check ((select private.is_richgo_admin()));

create policy "users_read_own_earnings_or_admin" on public.earnings
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_richgo_admin()));
create policy "admins_manage_earnings" on public.earnings
for all to authenticated using ((select private.is_richgo_admin()))
with check ((select private.is_richgo_admin()));

create policy "users_read_own_withdrawals_or_admin" on public.withdrawal_requests
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_richgo_admin()));
create policy "admins_manage_withdrawals" on public.withdrawal_requests
for all to authenticated using ((select private.is_richgo_admin()))
with check ((select private.is_richgo_admin()));

revoke insert, update, delete on public.withdrawal_requests from authenticated;

drop policy if exists "authenticated_read_reference_assets" on storage.objects;
drop policy if exists "admins_upload_reference_assets" on storage.objects;
drop policy if exists "admins_update_reference_assets" on storage.objects;
drop policy if exists "admins_delete_reference_assets" on storage.objects;
drop policy if exists "users_upload_own_submission_files" on storage.objects;
drop policy if exists "users_read_own_submission_files_or_admin" on storage.objects;
drop policy if exists "users_delete_own_unsubmitted_files_or_admin" on storage.objects;
drop policy if exists "admins_manage_thumbnail_files" on storage.objects;

create policy "authenticated_read_reference_assets" on storage.objects
for select to authenticated using (
  bucket_id in ('reference-videos','thumbnails')
  and (
    (select private.is_richgo_admin())
    or exists (select 1 from public.reference_videos v where v.storage_path = name and v.status = 'published')
    or exists (select 1 from public.reference_videos v where v.thumbnail_path = name and v.status = 'published')
  )
);
create policy "admins_upload_reference_assets" on storage.objects
for insert to authenticated with check (
  bucket_id in ('reference-videos','thumbnails') and (select private.is_richgo_admin())
);
create policy "admins_update_reference_assets" on storage.objects
for update to authenticated using (
  bucket_id in ('reference-videos','thumbnails') and (select private.is_richgo_admin())
) with check (
  bucket_id in ('reference-videos','thumbnails') and (select private.is_richgo_admin())
);
create policy "admins_delete_reference_assets" on storage.objects
for delete to authenticated using (
  bucket_id in ('reference-videos','thumbnails') and (select private.is_richgo_admin())
);

create policy "users_upload_own_submission_files" on storage.objects
for insert to authenticated with check (
  bucket_id = 'submissions' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "users_read_own_submission_files_or_admin" on storage.objects
for select to authenticated using (
  bucket_id = 'submissions'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_richgo_admin()))
);
create policy "users_delete_own_unsubmitted_files_or_admin" on storage.objects
for delete to authenticated using (
  bucket_id = 'submissions'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_richgo_admin()))
);
create policy "admins_manage_thumbnail_files" on storage.objects
for all to authenticated using (
  bucket_id = 'thumbnails' and (select private.is_richgo_admin())
) with check (
  bucket_id = 'thumbnails' and (select private.is_richgo_admin())
);

drop function if exists public.is_richgo_admin();

create or replace function public.request_withdrawal(
  p_amount numeric,
  p_payment_method text,
  p_account_number text
)
returns public.withdrawal_requests
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_earned numeric(12,2);
  v_reserved numeric(12,2);
  v_request public.withdrawal_requests;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a valid withdrawal amount' using errcode = '22023';
  end if;
  if p_payment_method not in ('bkash','nagad','bank') then
    raise exception 'Unsupported payment method' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_account_number,''))) < 5 then
    raise exception 'Enter a valid payment account' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  select coalesce(sum(e.amount),0) into v_earned
  from public.earnings e where e.user_id = v_user and e.status = 'available';

  select coalesce(sum(w.amount),0) into v_reserved
  from public.withdrawal_requests w
  where w.user_id = v_user and w.status in ('pending','processing','paid');

  if p_amount > v_earned - v_reserved then
    raise exception 'Insufficient available balance' using errcode = '22023';
  end if;

  insert into public.withdrawal_requests
    (user_id, amount, currency, payment_method, account_number, status)
  values (v_user, p_amount, 'BDT', p_payment_method, trim(p_account_number), 'pending')
  returning * into v_request;

  return v_request;
end;
$$;
revoke all on function public.request_withdrawal(numeric,text,text) from public, anon;
grant execute on function public.request_withdrawal(numeric,text,text) to authenticated;
