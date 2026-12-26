# RichGo release — launch polish

Production Worker detected in the successful main-branch deployment log (2026-12-22):
https://richgo.emysan-ceo.workers.dev

## Review and deploy

1. Review and merge the launch-polish pull request into main. Do not merge before approval.
2. Open GitHub Actions > Deploy RichGo to Cloudflare Workers. Confirm the run for the merged commit succeeds. The repository's configured Cloudflare workflow deploys on main pushes.
3. Open the Worker URL above (or the custom production domain if configured). Refresh once to pick up the new PWA shell.
4. In Supabase Authentication > URL Configuration, verify the actual production URL and allowed redirect URL(s).
5. Confirm sender/SMTP and email confirmation by signing up a separate test creator.
6. Sign in as admin, open Tasks > Upload video, choose a short MP4 and a custom or automatic thumbnail, enter a title, instructions and funded positive USD reward.
7. Save one draft; verify it is absent from the member feed. Publish another task; verify it appears and plays for the member. Refresh the feed if the member is already signed in.
8. Submit a recreation from the test creator, approve it once, and verify the correct wallet balance. Confirm withdrawal reservation and manual payout handling using a controlled test.
9. Announce the platform only after these production smoke checks pass. Send marketing email to opted-in recipients, provide a working opt-out, and describe rewards as conditional on approval. Only use videos the platform and creators have permission to reproduce.

## Notes

- The frontend retains Supabase protection and private buckets; no SQL migrations or production data changes are included in this release.
- The upload maximum shown in the UI is a client cap; the actual Supabase plan/bucket limit may be lower. MP4 (H.264/AAC) is recommended for cross-device playback.
- A signed media link is refreshed on opening a task. Draft and archived tasks are excluded from the member feed.
- The production database and browser end-to-end verification remain required. The release was checked with JavaScript syntax checks and simulated upload, publish, draft, rejected input, failed save cleanup, and member visibility.

## Final UI pass
- Visitor onboarding: clear Sign in / Create account switch; marketing links can use `?join=1` to open the signup form without submitting anything.
- Creator interface: desktop sidebar, mobile navigation, direct task search, clear task actions, and responsive media grid. Admin interface includes published, draft, and archived filters and direct uploads.
- UI smoke workflow checks actual browser layouts at mobile, tablet and desktop viewport widths with isolated fixture data, including upload and publish flow simulation. The browser tests are not an authenticated production test.
