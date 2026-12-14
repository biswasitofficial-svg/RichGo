# RichGo architecture

## Frontend

A responsive, installable static PWA. The app uses plain HTML, CSS and JavaScript so it can be hosted by any static web host without a build pipeline. Supabase JS is loaded from a pinned ESM CDN version.

## Backend

Supabase project: `rsiadqcdewqmagexlffa` (RichGo organization).

### Tables

- `profiles`: account profile and trusted role field.
- `reference_videos`: admin-managed tasks, reference media path, instructions and reward.
- `submissions`: one recreation per member and reference video, with moderation state and reviewer feedback.
- `earnings`: rewards created only after approval.
- `withdrawal_requests`: member payout requests and admin processing state.

### Storage

Private buckets:
- `reference-videos`: admin-uploaded reference videos.
- `submissions`: member-uploaded recreations.
- `thumbnails`: optional reference thumbnails.

### Security

- Every application table has Row Level Security enabled.
- Member reads are scoped to their own rows; published references are visible to signed-in members.
- Admin status is stored in `profiles.role`, not in user-editable metadata.
- The admin RLS helper is stored in the non-exposed `private` schema.
- Withdrawal requests are created through the `request_withdrawal` database function. It derives the user from `auth.uid()`, serializes requests per user with an advisory transaction lock, and checks available earnings against pending, processing and paid withdrawals.
- The `richgo-admin` Edge Function verifies the caller's JWT and admin role before it performs moderation or withdrawal updates with the service-role key.
- Never put the service-role key in frontend code or repository configuration.

## User journey

Sign up → browse published references and BDT rewards → watch task and instructions → record with camera or upload a recreation → preview and submit → track review status → admin approval credits reward → withdrawal request → manual payment by admin.

## Deployment

Supabase provides authentication, Postgres, Storage and Edge Functions. It does not host this static frontend. Deploy the repository root to a static host such as Vercel or Cloudflare Pages, then add the deployed origin to Supabase Auth URL Configuration.
