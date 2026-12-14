revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

revoke insert, update, delete on public.submissions from authenticated;
grant insert (user_id, video_id, submitted_path, submitted_url, note) on public.submissions to authenticated;

revoke insert, update, delete on public.earnings from authenticated;

revoke insert, update, delete on public.withdrawal_requests from authenticated;
grant insert (user_id, amount, currency, payment_method, account_number) on public.withdrawal_requests to authenticated;
