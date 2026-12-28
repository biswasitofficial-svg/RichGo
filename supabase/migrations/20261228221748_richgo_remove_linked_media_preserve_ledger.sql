-- Deleted media can retain a private ledger reference when past recreation rows depend on it.
-- No existing data changes; current admin-only UPDATE policy continues to apply.
alter table public.reference_videos add column content_deleted_at timestamptz;
alter table public.reference_videos add constraint richgo_deleted_content_has_no_media
check (content_deleted_at is null or
  (status='archived' and storage_path is null and thumbnail_path is null and coalesce(external_video_url,'')=''));
create policy richgo_member_cannot_insert_deleted_content on public.reference_videos
as restrictive for insert to authenticated
with check (content_deleted_at is null or (select private.is_richgo_admin()));
