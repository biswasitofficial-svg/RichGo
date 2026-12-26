begin;
create or replace function private.richgo_reference_task_metrics()
returns table(video_id uuid,recreation_count bigint,paid_creator_count bigint,total_earned_usd numeric)
language sql stable security definer set search_path='' as $$
 select v.id,
  count(distinct s.user_id)::bigint,
  count(distinct s.user_id) filter(where e.id is not null and e.status in ('available','paid') and e.currency='USD')::bigint,
  coalesce(sum(e.amount) filter(where e.status in ('available','paid') and e.currency='USD'),0)::numeric
 from public.reference_videos v left join public.submissions s on s.video_id=v.id left join public.earnings e on e.submission_id=s.id
 where auth.uid() is not null and (v.status='published' or private.is_richgo_admin())
 and (not v.app_exclusive or private.is_richgo_admin() or private.richgo_has_install_bonus_access())
 group by v.id
$$;
revoke execute on function private.richgo_reference_task_metrics() from public,anon;
grant execute on function private.richgo_reference_task_metrics() to authenticated;
create or replace function public.richgo_reference_task_metrics()
returns table(video_id uuid,recreation_count bigint,paid_creator_count bigint,total_earned_usd numeric)
language sql stable security invoker set search_path='' as $$select * from private.richgo_reference_task_metrics()$$;
revoke execute on function public.richgo_reference_task_metrics() from public,anon;
grant execute on function public.richgo_reference_task_metrics() to authenticated;
commit;