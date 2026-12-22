-- The client only updates conversation activity and read receipts.
-- Do not let a logged-in member or admin rewrite sender/body/ownership through the Data API.
revoke update on table public.inbox_messages from authenticated;
revoke update (id, thread_id, sender_id, body, created_at, read_at) on table public.inbox_messages from authenticated;
grant update (read_at) on table public.inbox_messages to authenticated;

revoke update on table public.inbox_threads from authenticated;
revoke update (id, user_id, created_by, subject, thread_type, created_at, updated_at) on table public.inbox_threads from authenticated;
grant update (updated_at) on table public.inbox_threads to authenticated;
