CREATE TABLE public.richgo_partner_creators (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
 source_app text NOT NULL CHECK (char_length(btrim(source_app)) BETWEEN 1 AND 80),
 position integer NOT NULL CHECK(position BETWEEN 1 AND 1000000),
 follower_count bigint NOT NULL CHECK(follower_count BETWEEN 0 AND 1000000000),
 total_earned numeric(13,2) NOT NULL CHECK(total_earned BETWEEN 0 AND 1000000000),
 created_by uuid NOT NULL REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.richgo_partner_creators ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.richgo_partner_creators TO authenticated;
CREATE POLICY richgo_partner_read ON public.richgo_partner_creators FOR SELECT TO authenticated USING (true);
CREATE POLICY richgo_partner_insert ON public.richgo_partner_creators FOR INSERT TO authenticated WITH CHECK ((select private.is_richgo_admin()) AND created_by=(select auth.uid()));
CREATE POLICY richgo_partner_update ON public.richgo_partner_creators FOR UPDATE TO authenticated USING ((select private.is_richgo_admin())) WITH CHECK ((select private.is_richgo_admin()));
CREATE POLICY richgo_partner_delete ON public.richgo_partner_creators FOR DELETE TO authenticated USING ((select private.is_richgo_admin()));
CREATE INDEX richgo_partner_position_idx ON public.richgo_partner_creators(position,id);
CREATE INDEX richgo_partner_creator_idx ON public.richgo_partner_creators(created_by);
CREATE OR REPLACE FUNCTION private.richgo_my_rank_impl()
RETURNS TABLE(rank_position bigint,ranked_creators bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $f$
BEGIN
 IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='28000'; END IF;
 RETURN QUERY WITH ranks AS (SELECT creator_id,row_number() OVER(ORDER BY total_earned DESC,follower_count DESC,joined_at ASC NULLS LAST,creator_id ASC) AS position FROM private.richgo_public_creators())
 SELECT (SELECT position FROM ranks WHERE creator_id=(SELECT auth.uid())),(SELECT count(*) FROM ranks);
END $f$;
