-- The sole administrator can publish their own pending official reference
-- created while using User Preview. Ordinary member review remains admin-only.
-- Publishing sets reference reward terms; it never credits the uploader.
CREATE OR REPLACE FUNCTION private.richgo_review_original(p_video_id uuid, p_decision text, p_reward numeric, p_note text DEFAULT ''::text)
 RETURNS public.reference_videos
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE reviewer uuid:=auth.uid(); item public.reference_videos;
BEGIN
  IF reviewer IS NULL OR NOT private.is_richgo_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE='42501';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('published','rejected') OR p_reward IS NULL OR p_reward<0
      OR p_reward>1000 OR p_reward<>round(p_reward,2) THEN
    RAISE EXCEPTION 'Invalid review decision or reward' USING ERRCODE='22023';
  END IF;
  SELECT * INTO item FROM public.reference_videos WHERE id=p_video_id FOR UPDATE;
  IF NOT FOUND OR item.status<>'pending_review' OR item.source_submission_id IS NOT NULL THEN
    RAISE EXCEPTION 'Original upload is not awaiting review' USING ERRCODE='22023';
  END IF;
  IF item.created_by=reviewer AND p_decision<>'published' THEN
    RAISE EXCEPTION 'Use Delete for your own admin upload' USING ERRCODE='22023';
  END IF;
  IF p_decision='published' AND (
    item.storage_path IS NULL OR item.storage_path NOT LIKE (item.created_by::text||'/%')
    OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id='reference-videos' AND name=item.storage_path)
  ) THEN
    RAISE EXCEPTION 'Original media is unavailable' USING ERRCODE='22023';
  END IF;
  UPDATE public.reference_videos
  SET status=p_decision, reward_amount=CASE WHEN p_decision='published' THEN p_reward ELSE 0 END,
      currency='USD', original_reviewed_by=reviewer,original_reviewed_at=now(),
      original_review_note=left(coalesce(p_note,''),2000)
  WHERE id=item.id RETURNING * INTO item;
  RETURN item;
END
$function$;
