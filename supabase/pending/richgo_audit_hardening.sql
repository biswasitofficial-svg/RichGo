-- Preserve existing genuine ranking output; remove SECURITY DEFINER from exposed API.
ALTER FUNCTION public.richgo_public_creators() SET SCHEMA private;
ALTER FUNCTION private.richgo_public_creators() SET search_path TO '';
REVOKE ALL ON FUNCTION private.richgo_public_creators() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.richgo_public_creators() TO authenticated;
CREATE FUNCTION public.richgo_public_creators()
RETURNS TABLE(creator_id uuid, display_name text, avatar_url text, follower_count bigint, total_earned numeric, approved_videos bigint, joined_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $$ SELECT * FROM private.richgo_public_creators() WHERE auth.uid() IS NOT NULL $$;
REVOKE ALL ON FUNCTION public.richgo_public_creators() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.richgo_public_creators() TO authenticated;

-- Member original posts cannot masquerade as approved recreations or reference unrelated thumbnails.
CREATE POLICY richgo_member_original_asset_guard ON public.reference_videos AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK ((SELECT private.is_richgo_admin()) OR (source_submission_id IS NULL AND thumbnail_path IS NULL));
-- Match storage object type with its corresponding reference field; never treat thumbnail paths as original files.
ALTER POLICY authenticated_read_reference_assets ON storage.objects
USING (
  (bucket_id IN ('reference-videos','thumbnails')) AND
  ((SELECT private.is_richgo_admin()) OR EXISTS (
    SELECT 1 FROM public.reference_videos v
    WHERE v.status='published' AND
      ((bucket_id='reference-videos' AND v.storage_path=objects.name) OR
      (bucket_id='thumbnails' AND v.thumbnail_path=objects.name))
  ))
);
CREATE INDEX IF NOT EXISTS richgo_earnings_created_by_idx ON public.earnings(created_by);
CREATE INDEX IF NOT EXISTS richgo_messages_sender_idx ON public.inbox_messages(sender_id);
CREATE INDEX IF NOT EXISTS richgo_threads_created_by_idx ON public.inbox_threads(created_by);
CREATE INDEX IF NOT EXISTS richgo_references_creator_idx ON public.reference_videos(created_by);
CREATE INDEX IF NOT EXISTS richgo_submissions_reviewed_idx ON public.submissions(reviewed_by);
CREATE INDEX IF NOT EXISTS richgo_follows_following_idx ON public.user_follows(following_id);
CREATE INDEX IF NOT EXISTS richgo_notifications_created_by_idx ON public.user_notifications(created_by);
CREATE INDEX IF NOT EXISTS richgo_notifications_user_idx ON public.user_notifications(user_id);
CREATE INDEX IF NOT EXISTS richgo_withdrawals_processed_idx ON public.withdrawal_requests(processed_by);
