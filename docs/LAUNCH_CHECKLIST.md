# RichGo production launch checklist

This checklist separates completed repository/backend setup from the remaining account-owner actions. Do not announce a public launch until the member-to-payout journey has been tested end to end.

## Verified in the connected project

- [x] Supabase project is `ACTIVE_HEALTHY`.
- [x] All six SQL migrations in this repository are recorded as applied.
- [x] The five application tables exist and have Row Level Security enabled.
- [x] The three private Storage buckets exist: `reference-videos`, `submissions`, and `thumbnails`.
- [x] The `richgo-admin` Edge Function is active and JWT verification is enabled.
- [x] GitHub Actions validation passed on the current `main` commit (JavaScript, service worker, config module and PWA manifest checks).
- [x] The Vercel GitHub integration reported a ready preview deployment for the feature branch.

## Required before public launch

### 1. Frontend deployment

- [ ] Confirm the intended production hostname (the auth guide currently documents `https://richgo.vercel.app`).
- [ ] Confirm the latest `main` commit has a successful production deployment in Vercel.
- [ ] Open the production URL on desktop and a real mobile device; verify sign-in screen, responsive layout, refresh/deep-link behavior and PWA install prompt.
- [ ] Confirm the production URL is served over HTTPS.

### 2. Supabase Auth and email

- [ ] In Authentication → URL Configuration, set Site URL to the actual production URL.
- [ ] Add the production URL, the active preview URL(s), and `http://localhost:4173/**` to Redirect URLs.
- [ ] Confirm Email provider and email confirmation are enabled.
- [ ] Configure custom SMTP and paste the branded confirmation and recovery templates from `supabase/templates/`.
- [ ] Test signup confirmation, resend confirmation, sign-in, forgot password and password reset using a non-admin test account.

### 3. First administrator

- [ ] Create the owner's account from the RichGo signup screen.
- [ ] Promote only the intended owner account using the SQL in [ADMIN_SETUP.md](ADMIN_SETUP.md).
- [ ] Sign out and back in; verify the admin navigation and admin overview appear.
- [ ] Keep the admin account protected with a unique strong password and secure access to its email inbox.

### 4. End-to-end creator workflow

- [ ] As admin, create a draft reference task with title, instructions, reward and a reference video.
- [ ] Publish the task and verify it appears to a normal member.
- [ ] As a separate member account, upload a short test recreation; verify upload progress and preview.
- [ ] Confirm duplicate submission for the same reference is rejected.
- [ ] As admin, review the submission and approve it; verify exactly one earning is credited.
- [ ] Verify the member can see the approved reward in the wallet.
- [ ] Submit a withdrawal request using a test payment account; verify the available balance is reserved.
- [ ] As admin, move the request to processing and then paid; verify the wallet does not allow the same funds to be withdrawn again.
- [ ] Test a rejected withdrawal and confirm the amount becomes available again.
- [ ] Delete test content/accounts only after retaining any records needed for audit.

### 5. Operational controls

- [ ] Decide the minimum withdrawal amount, review turnaround target, member eligibility rules and public-facing terms/privacy/refund policy.
- [ ] Publish clear content rules: members must own or have permission to use their recreated videos and uploaded material.
- [ ] Define a process for reporting harmful, infringing or fraudulent submissions.
- [ ] Monitor Supabase storage quota and bandwidth; each video bucket currently permits uploads up to 1 GB, subject to plan limits.
- [ ] Review Supabase Security Advisor findings. The public `request_withdrawal` SECURITY DEFINER RPC is intentional: it validates `auth.uid()`, serializes balance checks and inserts only the caller's withdrawal request. Do not remove its execute permission without replacing the member withdrawal workflow.
- [ ] Back up the database and document who can access the Supabase and Vercel owner accounts.

## Current live-data note

At the time this checklist was prepared, the connected Supabase database contained zero profiles, reference videos, submissions, earnings and withdrawal requests. The backend schema and storage are present, but the production member journey has not yet been exercised with real accounts and videos.
