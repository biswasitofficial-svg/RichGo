-- Admin-supplied optional activity, never a wallet or verified platform metric.
alter table public.reference_videos
  add column reported_download_count integer check (reported_download_count between 0 and 1000000000),
  add column reported_earner_count integer check (reported_earner_count between 0 and 1000000000),
  add column reported_total_earned_usd numeric(14,2) check (reported_total_earned_usd between 0 and 1000000000),
  add constraint reference_videos_reported_earnings_one_metric check (num_nonnulls(reported_earner_count, reported_total_earned_usd) <= 1);

-- Existing member publication remains available with NULL reported fields.
create policy "admin_reported_task_stats_insert_guard" on public.reference_videos
as restrictive for insert to authenticated
with check (
  (select private.is_richgo_admin()) or
  (reported_download_count is null and reported_earner_count is null and reported_total_earned_usd is null)
);

create policy "admin_reported_task_stats_update_guard" on public.reference_videos
as restrictive for update to authenticated
using (
  (select private.is_richgo_admin()) or
  (reported_download_count is null and reported_earner_count is null and reported_total_earned_usd is null)
)
with check (
  (select private.is_richgo_admin()) or
  (reported_download_count is null and reported_earner_count is null and reported_total_earned_usd is null)
);
