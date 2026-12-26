begin;
-- Retain the original existing uniqueness rules; remove only duplicate indexes introduced by this release.
drop index public.richgo_one_recreation_per_user_task;
drop index public.richgo_one_publication_per_recreation;
create index if not exists richgo_install_bonus_thread_idx on public.richgo_install_bonus_claims(thread_id);
create index if not exists richgo_install_bonus_reviewer_idx on public.richgo_install_bonus_claims(reviewed_by);
create index if not exists richgo_saved_video_idx on public.profile_saved_videos(video_id);
create index if not exists richgo_inbox_user_idx on public.inbox_threads(user_id,updated_at desc);
create index if not exists richgo_message_thread_idx on public.inbox_messages(thread_id,created_at);
create index if not exists richgo_submission_reference_idx on public.submissions(video_id);
commit;