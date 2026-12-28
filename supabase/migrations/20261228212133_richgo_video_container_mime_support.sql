-- Expand only video MIME types for the existing private media buckets.
-- Do not change public visibility, file-size limits, objects, or access policies.
DO $$
DECLARE changed integer;
BEGIN
 UPDATE storage.buckets
 SET allowed_mime_types=(SELECT array_agg(DISTINCT mime ORDER BY mime)
 FROM unnest(allowed_mime_types || ARRAY['video/3gpp','video/3gpp2','video/ogg','video/x-matroska','video/mpeg','video/x-msvideo','video/x-ms-wmv']::text[]) AS mime)
 WHERE id IN ('reference-videos','submissions') AND public=false AND file_size_limit=1073741824
 AND allowed_mime_types @> ARRAY['video/mp4','video/quicktime','video/webm','image/jpeg','image/png','image/webp']::text[];
 GET DIAGNOSTICS changed = ROW_COUNT;
 IF changed <> 2 THEN RAISE EXCEPTION 'Expected two private RichGo media buckets with existing limits'; END IF;
END $$;
