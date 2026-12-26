CREATE OR REPLACE FUNCTION private.richgo_review_recreation(p_submission_id uuid, p_status text, p_note text, p_amount numeric, p_published_path text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare reviewer uuid:=auth.uid(); sub public.submissions; ref public.reference_videos; existing public.earnings; publ uuid; expected_path text; ext text; creator_suffix text;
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
     select ' — V2 — '||left(coalesce(nullif(btrim(regexp_replace(p.full_name,'[[:space:]]+',' ','g')),''),'RichGo Creator'),60) into creator_suffix from public.profiles p where p.id=sub.user_id;
     creator_suffix:=coalesce(creator_suffix,' — V2 — RichGo Creator');
     insert into public.reference_videos(title,description,instructions,reward_amount,currency,status,created_by,storage_path,media_type,source_submission_id,app_exclusive)
       values(left(regexp_replace(coalesce(nullif(btrim(ref.title),''),'Creator upload'),'[[:space:]]+',' ','g'),180-char_length(creator_suffix))||creator_suffix,case when sub.note ~ '^Title: .* — V2 — ' then '' else coalesce(sub.note,'') end,'Watch this approved community recreation and create your own version.',p_amount,ref.currency,'published',sub.user_id,expected_path,sub.media_type,sub.id,ref.app_exclusive and p_amount>0) returning id into publ;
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
end $function$
