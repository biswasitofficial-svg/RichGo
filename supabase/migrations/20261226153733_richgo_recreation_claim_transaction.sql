begin;
alter table public.earnings add column claim_required boolean not null default false;
alter table public.earnings add constraint richgo_claim_requires_submission check (not claim_required or submission_id is not null);
create unique index richgo_one_recreation_per_user_task on public.submissions(user_id,video_id);
create unique index richgo_one_publication_per_recreation on public.reference_videos(source_submission_id) where source_submission_id is not null;
alter policy members_publish_own_original_videos on public.reference_videos with check (created_by=(select auth.uid()) and status='published' and reward_amount=0 and media_type in ('image','video') and storage_path like (select auth.uid())::text||'/%' and coalesce(external_video_url,'')='');
create or replace function private.richgo_validate_recreation() returns trigger language plpgsql security invoker set search_path='' as $$
declare ref public.reference_videos; uid uuid:=auth.uid();
begin
 if uid is null or private.is_richgo_admin() then return new; end if;
 select * into ref from public.reference_videos where id=new.video_id and status='published';
 if not found or ref.reward_amount<0.01 or ref.reward_amount>='Infinity'::numeric then raise exception 'Paid task is not available' using errcode='22023'; end if;
 if new.user_id<>uid or new.status<>'pending' or new.media_type<>ref.media_type or new.submitted_path is null or new.submitted_path not like uid::text||'/'||ref.id::text||'/%' or coalesce(new.submitted_url,'')<>'' then
  raise exception 'Invalid recreation ownership or media type' using errcode='42501';
 end if;
 new.requested_reward_amount:=ref.reward_amount;
 return new;
end $$;
revoke execute on function private.richgo_validate_recreation() from public,anon,authenticated;
create trigger richgo_validate_recreation_insert before insert on public.submissions for each row execute function private.richgo_validate_recreation();
create or replace function private.richgo_review_recreation(p_submission_id uuid,p_status text,p_note text,p_amount numeric,p_published_path text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare reviewer uuid:=auth.uid(); sub public.submissions; ref public.reference_videos; existing public.earnings; publ uuid; expected_path text; ext text;
begin
 if reviewer is null or not private.is_richgo_admin() then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_status is null or p_status not in ('approved','rejected','revision_requested') or p_amount is null or p_amount<0 or p_amount>1000 or p_amount<>round(p_amount,2) then raise exception 'Invalid review or reward' using errcode='22023';end if;
 select * into sub from public.submissions where id=p_submission_id for update;
 if not found then raise exception 'Submission not found' using errcode='22023';end if;
 if sub.user_id=reviewer then raise exception 'Cannot review own recreation' using errcode='42501';end if;
 select * into ref from public.reference_videos where id=sub.video_id;
 if not found then raise exception 'Reference not found' using errcode='22023';end if;
 select * into existing from public.earnings where submission_id=sub.id for update;
 if sub.status='approved' or existing.status in ('available','paid') then
   select id into publ from public.reference_videos where source_submission_id=sub.id;
   return jsonb_build_object('success',true,'submission_id',sub.id,'status',sub.status,'published_video_id',publ,'claim_required',coalesce(existing.claim_required,false),'reward_status',existing.status);
 end if;
 if p_status='approved' and sub.submitted_path is not null then
   select id into publ from public.reference_videos where source_submission_id=sub.id;
   if publ is null then
     ext:=lower(regexp_replace(sub.submitted_path,'^.*\.',''));
     if ext not in ('mp4','mov','webm','jpg','jpeg','png','webp') then raise exception 'Unsupported media extension' using errcode='22023';end if;
     expected_path:='community/'||sub.user_id::text||'/'||sub.id::text||'.'||ext;
     if p_published_path is distinct from expected_path or not exists(select 1 from storage.objects where bucket_id='reference-videos' and name=expected_path) then raise exception 'Published media copy is missing' using errcode='22023';end if;
     insert into public.reference_videos(title,description,instructions,reward_amount,currency,status,created_by,storage_path,media_type,source_submission_id,app_exclusive)
       values('Recreation: '||left(ref.title,120),sub.note,'Watch this approved community recreation and create your own version.',p_amount,ref.currency,'published',sub.user_id,expected_path,sub.media_type,sub.id,ref.app_exclusive and p_amount>0) returning id into publ;
   end if;
 end if;
 update public.submissions set status=p_status,reviewer_note=left(coalesce(p_note,''),2000),reviewed_by=reviewer,reviewed_at=now() where id=sub.id;
 if p_status='approved' and p_amount>0 then
   if existing.id is null then
     insert into public.earnings(user_id,submission_id,amount,currency,status,description,created_by,claim_required)
       values(sub.user_id,sub.id,p_amount,ref.currency,'pending','Approved: '||ref.title,reviewer,true) returning * into existing;
   else
     update public.earnings set amount=p_amount,currency=ref.currency,status='pending',description='Approved: '||ref.title,created_by=reviewer,claim_required=true where id=existing.id and status in ('pending','reversed') returning * into existing;
   end if;
 elsif existing.id is not null and existing.status='pending' then
   update public.earnings set status='reversed' where id=existing.id;
 end if;
 return jsonb_build_object('success',true,'submission_id',sub.id,'status',p_status,'published_video_id',publ,'claim_required',p_status='approved' and p_amount>0,'reward_status',case when p_status='approved' and p_amount>0 then 'pending' else null end);
end $$;
revoke execute on function private.richgo_review_recreation(uuid,text,text,numeric,text) from public,anon;
grant execute on function private.richgo_review_recreation(uuid,text,text,numeric,text) to authenticated;
create or replace function public.richgo_review_recreation(p_submission_id uuid,p_status text,p_note text,p_amount numeric,p_published_path text)
returns jsonb language sql security invoker set search_path='' as $$ select private.richgo_review_recreation(p_submission_id,p_status,p_note,p_amount,p_published_path) $$;
revoke execute on function public.richgo_review_recreation(uuid,text,text,numeric,text) from public,anon;
grant execute on function public.richgo_review_recreation(uuid,text,text,numeric,text) to authenticated;
create or replace function private.richgo_claim_recreation(p_submission_id uuid)
returns public.earnings language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); earning public.earnings;
begin
 if uid is null or private.is_richgo_admin() then raise exception 'Creator authentication required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select e.* into earning from public.earnings e join public.submissions s on s.id=e.submission_id
 where e.submission_id=p_submission_id and e.user_id=uid and s.user_id=uid and s.status='approved' and e.claim_required for update of e;
 if not found then raise exception 'Approved reward is not claimable' using errcode='22023';end if;
 if earning.status in ('available','paid') then return earning;end if;
 if earning.status<>'pending' then raise exception 'Reward is not available' using errcode='22023';end if;
 update public.earnings set status='available' where id=earning.id returning * into earning;
 return earning;
end $$;
revoke execute on function private.richgo_claim_recreation(uuid) from public,anon;
grant execute on function private.richgo_claim_recreation(uuid) to authenticated;
create or replace function public.richgo_claim_recreation(p_submission_id uuid)
returns public.earnings language sql security invoker set search_path='' as $$ select private.richgo_claim_recreation(p_submission_id) $$;
revoke execute on function public.richgo_claim_recreation(uuid) from public,anon;
grant execute on function public.richgo_claim_recreation(uuid) to authenticated;
commit;