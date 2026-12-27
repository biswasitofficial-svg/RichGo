-- RichGo member media moderation and 20% source-creator commission.
-- Existing posts and earnings remain unchanged. New member originals are private until reviewed.
ALTER TABLE public.reference_videos
  DROP CONSTRAINT reference_videos_status_check,
  ADD CONSTRAINT reference_videos_status_check CHECK (status IN ('draft','pending_review','published','archived','rejected')),
  ADD COLUMN original_reviewed_by uuid REFERENCES public.profiles(id),
  ADD COLUMN original_reviewed_at timestamptz,
  ADD COLUMN original_review_note text;

DROP POLICY members_publish_own_original_videos ON public.reference_videos;
DROP POLICY richgo_members_publish_own_original_images ON public.reference_videos;
CREATE POLICY members_submit_own_original_for_review ON public.reference_videos
FOR INSERT TO authenticated WITH CHECK (
  created_by=(SELECT auth.uid())
  AND status='pending_review'
  AND reward_amount=0 AND currency='USD'
  AND media_type IN ('video','image')
  AND storage_path LIKE ((SELECT auth.uid())::text||'/%')
  AND coalesce(external_video_url,'')=''
  AND source_submission_id IS NULL AND thumbnail_path IS NULL
  AND NOT app_exclusive
  AND original_reviewed_by IS NULL AND original_reviewed_at IS NULL AND original_review_note IS NULL
);
CREATE POLICY members_read_own_unpublished_original ON public.reference_videos
FOR SELECT TO authenticated USING (
  created_by=(SELECT auth.uid()) AND status IN ('pending_review','rejected') AND source_submission_id IS NULL
);
CREATE POLICY members_read_own_unpublished_original_asset ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id='reference-videos' AND EXISTS (
    SELECT 1 FROM public.reference_videos v
    WHERE v.storage_path=storage.objects.name AND v.created_by=(SELECT auth.uid())
      AND v.status IN ('pending_review','rejected') AND v.source_submission_id IS NULL
  )
);
-- A creator must not earn a recreation reward by submitting their own reference.
CREATE POLICY richgo_no_self_recreation ON public.submissions AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  (SELECT private.is_richgo_admin()) OR EXISTS (
    SELECT 1 FROM public.reference_videos v WHERE v.id=submissions.video_id AND v.created_by<>(SELECT auth.uid())
  )
);

-- Enforce the same transition at the database boundary even for a stale Admin UI.
CREATE OR REPLACE FUNCTION private.richgo_guard_original_moderation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
BEGIN
  IF OLD.status='pending_review' THEN
    IF NEW.status='pending_review' AND NEW.reward_amount<>0 THEN
      RAISE EXCEPTION 'Set reward when approving the upload' USING ERRCODE='22023';
    END IF;
    IF NEW.status<>OLD.status AND (
      NOT private.is_richgo_admin() OR NEW.status NOT IN ('published','rejected')
      OR NEW.original_reviewed_by IS DISTINCT FROM auth.uid()
      OR NEW.original_reviewed_at IS NULL OR NEW.original_reviewed_by IS NULL
    ) THEN
      RAISE EXCEPTION 'Use the original upload review action' USING ERRCODE='42501';
    END IF;
  ELSIF OLD.status='rejected' AND NEW.status<>OLD.status THEN
    RAISE EXCEPTION 'Rejected uploads require a new review submission' USING ERRCODE='22023';
  END IF;
  RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION private.richgo_guard_original_moderation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER richgo_guard_original_moderation
BEFORE UPDATE OF status,reward_amount ON public.reference_videos
FOR EACH ROW EXECUTE FUNCTION private.richgo_guard_original_moderation();

CREATE OR REPLACE FUNCTION private.richgo_review_original(p_video_id uuid,p_decision text,p_reward numeric,p_note text DEFAULT '')
RETURNS public.reference_videos
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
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
  IF NOT FOUND OR item.status<>'pending_review' OR item.source_submission_id IS NOT NULL OR item.created_by=reviewer THEN
    RAISE EXCEPTION 'Original upload is not awaiting review' USING ERRCODE='22023';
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
$fn$;
REVOKE ALL ON FUNCTION private.richgo_review_original(uuid,text,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.richgo_review_original(uuid,text,numeric,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.richgo_review_original(p_video_id uuid,p_decision text,p_reward numeric,p_note text DEFAULT '')
RETURNS public.reference_videos
LANGUAGE sql SET search_path TO ''
AS $fn$ SELECT private.richgo_review_original(p_video_id,p_decision,p_reward,p_note) $fn$;
REVOKE ALL ON FUNCTION public.richgo_review_original(uuid,text,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.richgo_review_original(uuid,text,numeric,text) TO authenticated;

-- The primary approved earning snapshots the recipient and amount. A separate
-- available earning is added ONLY upon the primary reward's successful claim.
-- Keep the recreation reward intact and enforce one commission per submission.
ALTER TABLE public.earnings
  ADD COLUMN creator_commission_recipient_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN creator_commission_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (creator_commission_amount>=0 AND creator_commission_amount<=200),
  ADD COLUMN commission_source_submission_id uuid REFERENCES public.submissions(id),
  ADD CONSTRAINT earnings_creator_commission_once UNIQUE(commission_source_submission_id),
  ADD CONSTRAINT earnings_commission_separate CHECK (
    commission_source_submission_id IS NULL OR (submission_id IS NULL AND NOT claim_required AND creator_commission_amount=0)
  );

CREATE OR REPLACE FUNCTION private.richgo_snapshot_creator_commission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE recipient uuid;
BEGIN
  -- Preserve the snapshot once a real claim has occurred.
  IF TG_OP='UPDATE' AND (OLD.status IN ('available','paid') OR NEW.status<>'pending') THEN
    NEW.creator_commission_recipient_id:=OLD.creator_commission_recipient_id;
    NEW.creator_commission_amount:=OLD.creator_commission_amount;
    RETURN NEW;
  END IF;
  IF TG_OP='INSERT' AND NEW.status<>'pending' THEN
    NEW.creator_commission_recipient_id:=NULL;
    NEW.creator_commission_amount:=0;
  END IF;
  IF NEW.status='pending' THEN
    NEW.creator_commission_recipient_id:=NULL;
    NEW.creator_commission_amount:=0;
    IF NEW.claim_required AND NEW.submission_id IS NOT NULL
      AND NEW.commission_source_submission_id IS NULL
      AND NEW.currency='USD' AND NEW.amount>0 AND NEW.amount<=1000 THEN
      SELECT v.created_by INTO recipient
      FROM public.submissions s
      JOIN public.reference_videos v ON v.id=s.video_id
      JOIN public.profiles p ON p.id=v.created_by
      WHERE s.id=NEW.submission_id AND s.status='approved'
        AND s.user_id=NEW.user_id AND v.created_by<>s.user_id AND p.role='user';
      IF recipient IS NOT NULL THEN
        NEW.creator_commission_recipient_id:=recipient;
        NEW.creator_commission_amount:=round(NEW.amount*0.20,2);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION private.richgo_snapshot_creator_commission() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER richgo_snapshot_creator_commission
BEFORE INSERT OR UPDATE ON public.earnings
FOR EACH ROW EXECUTE FUNCTION private.richgo_snapshot_creator_commission();

CREATE OR REPLACE FUNCTION private.richgo_release_creator_commission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE ref_title text;
BEGIN
  IF OLD.status='pending' AND NEW.status='available' AND NEW.claim_required
    AND NEW.submission_id IS NOT NULL AND NEW.creator_commission_recipient_id IS NOT NULL
    AND NEW.creator_commission_amount>0 AND NEW.creator_commission_recipient_id<>NEW.user_id
    AND NEW.currency='USD'
    AND EXISTS (SELECT 1 FROM public.submissions s WHERE s.id=NEW.submission_id AND s.user_id=NEW.user_id AND s.status='approved')
  THEN
    SELECT v.title INTO ref_title FROM public.submissions s
      JOIN public.reference_videos v ON v.id=s.video_id WHERE s.id=NEW.submission_id;
    INSERT INTO public.earnings(user_id,submission_id,amount,currency,status,description,created_by,claim_required,commission_source_submission_id)
      VALUES(NEW.creator_commission_recipient_id,NULL,NEW.creator_commission_amount,'USD','available',
        'Creator commission (20%): '||coalesce(ref_title,'Recreation'),NEW.created_by,false,NEW.submission_id)
      ON CONFLICT (commission_source_submission_id) DO NOTHING;
  END IF;
  RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION private.richgo_release_creator_commission() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER richgo_release_creator_commission
AFTER UPDATE OF status ON public.earnings
FOR EACH ROW EXECUTE FUNCTION private.richgo_release_creator_commission();
