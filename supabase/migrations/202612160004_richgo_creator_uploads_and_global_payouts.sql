-- Allow members to publish their own original videos into the community feed.
-- Creator uploads carry no task reward; reward-bearing reference tasks remain admin-managed.
drop policy if exists "members_publish_own_original_videos" on public.reference_videos;
create policy "members_publish_own_original_videos" on public.reference_videos
for insert to authenticated with check (
  created_by = (select auth.uid())
  and status = 'published'
  and reward_amount = 0
  and media_type = 'video'
  and storage_path is not null
  and coalesce(external_video_url, '') = ''
);

drop policy if exists "members_upload_own_reference_videos" on storage.objects;
create policy "members_upload_own_reference_videos" on storage.objects
for insert to authenticated with check (
  bucket_id = 'reference-videos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(storage.extension(name)) in ('mp4','webm','mov')
);

-- International payout destinations. These are withdrawal instructions, not a live payment processor.
alter table public.withdrawal_requests
  drop constraint if exists withdrawal_requests_payment_method_check;
alter table public.withdrawal_requests
  add constraint withdrawal_requests_payment_method_check
  check (payment_method in ('bkash','nagad','bank','payoneer','swift'));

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
  if p_payment_method not in ('bkash','nagad','bank','payoneer','swift') then
    raise exception 'Unsupported payment method' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_account_number,''))) < 5 then
    raise exception 'Enter a valid payment account' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select coalesce(sum(e.amount),0) into v_earned
  from public.earnings e
  where e.user_id = v_user and e.status = 'available' and e.currency = 'USD';
  select coalesce(sum(w.amount),0) into v_reserved
  from public.withdrawal_requests w
  where w.user_id = v_user and w.status in ('pending','processing','paid') and w.currency = 'USD';
  if p_amount > v_earned - v_reserved then
    raise exception 'Insufficient available balance' using errcode = '22023';
  end if;

  insert into public.withdrawal_requests
    (user_id, amount, currency, payment_method, account_number, status)
  values (v_user, p_amount, 'USD', p_payment_method, trim(p_account_number), 'pending')
  returning * into v_request;
  return v_request;
end;
$$;
revoke all on function public.request_withdrawal(numeric,text,text) from public, anon;
grant execute on function public.request_withdrawal(numeric,text,text) to authenticated;
