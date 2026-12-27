-- Optional Bengali task-specific notes. Universal guides are provided by the frontend.
-- Preserve existing task notes, ownership and rewards.
ALTER TABLE public.reference_videos
  ADD COLUMN instructions_bn text NOT NULL DEFAULT ''
  CHECK (char_length(instructions_bn) <= 2000);

UPDATE public.reference_videos
SET instructions_bn = CASE instructions
  WHEN 'Watch this approved community recreation and create your own version.'
    THEN 'অনুমোদিত এই কমিউনিটি রিক্রিয়েশনটি দেখুন এবং নিজের সংস্করণ তৈরি করুন।'
  WHEN 'Watch the video, read the description and create your own original version. Upload your recreation for admin review.'
    THEN 'ভিডিও দেখুন, বিবরণ পড়ুন এবং নিজের মৌলিক সংস্করণ তৈরি করুন। অ্যাডমিন রিভিউয়ের জন্য নিজের তৈরি ভিডিও আপলোড করুন।'
  WHEN 'Study the photo, read the description and create an original recreation. Upload your own photo for admin review.'
    THEN 'ছবিটি দেখুন, বিবরণ পড়ুন এবং নতুন করে নিজের ছবি তৈরি করুন। অ্যাডমিন রিভিউয়ের জন্য নিজের ছবি আপলোড করুন।'
END
WHERE instructions IN (
  'Watch this approved community recreation and create your own version.',
  'Watch the video, read the description and create your own original version. Upload your recreation for admin review.',
  'Study the photo, read the description and create an original recreation. Upload your own photo for admin review.'
);
