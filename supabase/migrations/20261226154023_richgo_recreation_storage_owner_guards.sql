begin;
alter policy users_delete_own_unsubmitted_files_or_admin on storage.objects using (
 bucket_id='submissions' and ((select private.is_richgo_admin()) or
 ((storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.submissions s where s.submitted_path=name)))
);
alter policy users_upload_own_submission_files on storage.objects with check (
 bucket_id='submissions' and (storage.foldername(name))[1]=(select auth.uid())::text and
 exists(select 1 from public.reference_videos v where v.id::text=(storage.foldername(name))[2] and v.status='published' and v.reward_amount>=0.01 and v.reward_amount<'Infinity'::numeric
 and ((v.media_type='video' and lower(storage.extension(name)) in ('mp4','webm','mov')) or (v.media_type='image' and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'))))
);
commit;