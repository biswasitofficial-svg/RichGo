-- Prepared in QA branch from live Supabase performance advisor findings.
-- Deploy only after normal migration review. This does not alter RLS or modify existing rows.
create index if not exists richgo_earnings_commission_recipient_idx on public.earnings (creator_commission_recipient_id);
create index if not exists richgo_reference_original_reviewer_idx on public.reference_videos (original_reviewed_by);
create index if not exists richgo_video_history_video_id_idx on public.video_history (video_id);
