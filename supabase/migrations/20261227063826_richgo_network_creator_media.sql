-- Authenticated read access only to images attached to a genuine network listing.
-- Only administrators can upload, replace, or remove files.
ALTER TABLE public.richgo_partner_creators
  ADD COLUMN avatar_path text,
  ADD COLUMN cover_path text,
  ALTER COLUMN position SET DEFAULT 1,
  ADD CONSTRAINT richgo_network_avatar_path CHECK (
    avatar_path IS NULL OR avatar_path ~ ('^' || id::text || '/avatar/[0-9a-f-]{36}\.(jpg|png|webp)$')
  ),
  ADD CONSTRAINT richgo_network_cover_path CHECK (
    cover_path IS NULL OR cover_path ~ ('^' || id::text || '/cover/[0-9a-f-]{36}\.(jpg|png|webp)$')
  );

INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('richgo-network-media','richgo-network-media',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id='richgo-network-media' AND public) THEN
    RAISE EXCEPTION 'Network media bucket must be private';
  END IF;
END $$;

CREATE POLICY richgo_network_media_read ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id='richgo-network-media' AND (
    (SELECT private.is_richgo_admin()) OR EXISTS (
      SELECT 1 FROM public.richgo_partner_creators c
      WHERE c.avatar_path=storage.objects.name OR c.cover_path=storage.objects.name
    )
  )
);
CREATE POLICY richgo_network_media_insert ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id='richgo-network-media' AND (SELECT private.is_richgo_admin())
  AND name ~ '^[0-9a-f-]{36}/(avatar|cover)/[0-9a-f-]{36}\.(jpg|png|webp)$'
);
CREATE POLICY richgo_network_media_delete ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id='richgo-network-media' AND (SELECT private.is_richgo_admin())
);
