# RichGo

RichGo is a mobile-first creator-rewards platform. Admins publish reference videos and set a reward for each task. Members recreate the reference, upload their submission, and earn the listed reward when an admin approves it.

## Current architecture

- Frontend: installable static PWA (HTML, CSS, JavaScript modules; no build pipeline). See [architecture](docs/ARCHITECTURE.md) and [shared UI library](docs/UI_COMPONENT_LIBRARY.md).
- Authentication, database and private video storage: Supabase project `rsiadqcdewqmagexlffa` in the RichGo organization.
- Admin review and moderation: Supabase Edge Function `richgo-admin`.
- Source of truth: this GitHub repository.

Supabase provides the backend; it does not host the static website frontend. Deploy the repository root to a static host such as Vercel or Cloudflare Pages.

## Core workflows

### Member

1. Sign up or sign in with email and password.
2. Browse published reference videos and read the instructions and reward.
3. Record a recreation with the device camera or upload an MP4, WebM or MOV video. Preview the selected video and submit one entry for that reference.
4. Track the submission status (pending, approved, rejected or revision requested) and read reviewer feedback.
5. See approved rewards in the wallet and request a withdrawal to bKash, Nagad or bank.

### Admin

1. Sign in with an account promoted to the admin role in Supabase.
2. Upload reference videos, add instructions and set the reward amount in BDT.
3. Review submitted videos and approve, reject or request a revision.
4. Process withdrawal requests and mark completed payments.

## Setup

1. Serve the repository root over localhost or deploy it as a static site.
2. The frontend reads the public Supabase URL and publishable key from `config.js`. The publishable key is intended for browser use; never put a Supabase service-role or secret key in frontend code.
3. Add the deployed site URL to Supabase Authentication URL Configuration (Site URL and Redirect URLs).
4. Enable email confirmations and configure Custom SMTP using [the Auth email setup guide](docs/AUTH_EMAIL_SETUP.md).
5. Create the first account using the app's sign-up screen.
6. Promote that account to admin using the SQL in [docs/ADMIN_SETUP.md](docs/ADMIN_SETUP.md).
7. Sign out and sign in again so the app loads the updated profile role.
8. Follow the [production launch checklist](docs/LAUNCH_CHECKLIST.md) before inviting members.

For local testing, run `python3 -m http.server 4173` from the repository root and open `http://localhost:4173`.

## Database and functions

- SQL migrations are in `supabase/migrations/`.
- The deployed admin function source is in `supabase/functions/richgo-admin/`.
- Private Storage buckets: `reference-videos`, `submissions`, and `thumbnails`.
- All member data is protected by Row Level Security. The service-role key is used only inside the Edge Function.

## Important product rules

- A member can submit once per reference video (database unique constraint).
- A reward is credited only after admin approval.
- Withdrawal requests are checked against the member's available balance in a transaction-safe database function.
- The app does not process bKash/Nagad/bank payments automatically. An admin records the actual off-platform payment result.
- Video uploads use resumable TUS transfers for better retry behavior. Upload limits still depend on the Supabase plan's storage quota and maximum file size.

## Project status

- The PWA, Supabase integration, USD wallet, creator network rankings, bilingual recreation guides, and original upload approvals are on `main` (v46+).
- Database schema comprises **40 applied SQL migrations plus one proposed QA index migration** in `supabase/migrations/`, paired with the `richgo-admin` Edge Function (with strict UUID validation, JSON body guards, and security response headers) and private Storage buckets.
- Installable PWA assets now include unclipped centered SVG emblems, PNG icons (`192×192`, `512×512`, `maskable`, `apple-touch-icon`), and an offline fallback page (`offline.html`).
- Security & caching headers (`HSTS`, scoped `CSP`, `X-Frame-Options: DENY`, `sw.js` `no-cache`, `manifest.webmanifest` content type) are synchronized across `vercel.json` and `_headers`.
- Automated checks run in GitHub Actions (`validate.yml`), including `tests/publish-ready.test.cjs`.
- Before opening public registration, complete the remaining account-owner operational checks in [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) (production Auth URLs & SMTP templates, first admin promotion, end-to-end upload/payout test, and public Terms/Privacy/Refund policies).

See [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) for the remaining operational steps, and [QA audit v58](docs/QA_AUDIT_V58.md) for the separate preview and remaining test coverage.
