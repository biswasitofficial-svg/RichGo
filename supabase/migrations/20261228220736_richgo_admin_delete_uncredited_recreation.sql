-- Admin-only deletion of uncredited, unpublished recreation history.
-- Preserve all reward and commission rows and any derived published post.
create policy richgo_admin_delete_uncredited_recreation on public.submissions
as restrictive for delete to authenticated
using (
  (select private.is_richgo_admin())
  and status in ('pending','rejected','revision_requested')
  and not exists(select 1 from public.earnings e where e.submission_id=submissions.id or e.commission_source_submission_id=submissions.id)
  and not exists(select 1 from public.reference_videos v where v.source_submission_id=submissions.id)
);
grant delete on public.submissions to authenticated;
