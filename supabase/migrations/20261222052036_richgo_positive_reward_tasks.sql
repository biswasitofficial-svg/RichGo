-- Require a real reward on official admin-published earning tasks.
-- Member-owned community posts still use zero reward, and existing rows are retained.
create policy "richgo_admin_paid_task_insert_guard" on public.reference_videos
as restrictive for insert to authenticated with check (
  not (select private.is_richgo_admin()) or status <> 'published'
  or (reward_amount >= 0.01 and reward_amount < 'Infinity'::numeric)
);
create policy "richgo_admin_paid_task_update_guard" on public.reference_videos
as restrictive for update to authenticated using (true) with check (
  not (select private.is_richgo_admin()) or status <> 'published'
  or (reward_amount >= 0.01 and reward_amount < 'Infinity'::numeric)
);
-- Non-admin submissions can only target published, positive-reward references.
create policy "richgo_paid_submission_insert_guard" on public.submissions
as restrictive for insert to authenticated with check (
  (select private.is_richgo_admin()) or exists (
    select 1 from public.reference_videos v
    where v.id = video_id and v.status = 'published'
      and v.reward_amount >= 0.01 and v.reward_amount < 'Infinity'::numeric
  )
);
