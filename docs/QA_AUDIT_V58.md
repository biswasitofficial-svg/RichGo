# RichGo QA audit — 29 December 2026

Baseline production v57, commit 71ec87b6662e8eaa80fdf274a4bd8698bbdb7636.
Live JavaScript matched that commit. QA branch is independent of main.

## Directly observed

- Public desktop: login/signup forms and required field validation, password
  visibility and forgot-password navigation worked. Public /privacy, /terms,
  /help and entry routes /login, /signup, /dashboard returned 404.
- Admin desktop (1920×1080): 13 read-only UI journeys passed, including Home
  tab/search, Rewards, upload form, Chat, Notifications, zero-balance Wallet,
  Members, task detail, Dashboard, Settings and navigation.
- Creator preview: five Home tabs, $5 photo content and bilingual recreation
  guide worked. The photo detail had no Back/Close control. In two runs the
  current route persisted even after reload, blocking the remaining pages.
  Source confirmed the full-screen render had no exit control. Admin photo
  detail incorrectly displayed the label REFERENCE VIDEO; creator detail
  correctly showed Photo. A missing image during the admin observation was
  not reproduced in creator preview, so do not classify as a confirmed
  general media-loading bug.
- Live Supabase health advisor reported no health lints, 40 migrations,
  one disabled leaked-password protection warning; three foreign keys
  lacked covering indexes, sixteen indexes were unused at time checked,
  and seven overlapping permissive policies were performance warnings.

## QA-branch changes

1. Explicit full-screen Back action, safe route clearing including persisted
   detail, keyboard Escape/Tab handling, and photo/video administrative label.
2. Public help, preview privacy/terms drafts, explicit public entry routes.
3. Modular UI/feature/style/state/router/client and storage boundaries, shared
   layout and tokenized colors, 44px key mobile controls, desktop scrollbar
   accessibility and appropriate accent contrast.
4. Three covering indexes proposed in SQL only. No production migration or
   RLS change applied. Do not drop unused indexes without longer-term query
   evidence; do not combine policies until real member/admin access tests.
5. Regression and synthetic mobile browser tests; actual results are recorded
   by the workflow. No claim of real-device or production member coverage.

## Required before a production release

- Finish QA preview access, retest navigation using a real member account,
  inspect all mobile layouts, complete uploads/reviews/claims/withdrawal flows
  with isolated test data (not real customer funds), and verify role access.
- Review policies and add verified operator legal identity, contact, effective
  date, retention/deletion criteria and eligibility/dispute practices. The
  current draft is not a claim of compliance. Review applicable Bangladesh
  [Personal Data Protection Act, 2026](https://bdlaws.minlaw.gov.bd/act-details-1692.html?lang=en)
  and, if relevant, [GDPR Article 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).
- Evaluate leaked password protection based on Supabase plan and auth policy;
  see [password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
  Review proposed index migration, validate role permissions, and check actual
  query plans; never apply production migrations merely to complete a QA audit.
- Do not merge or deploy the production branch without approval.

## Verified mobile test results

[Chromium run](https://github.com/biswasitofficial-svg/RichGo/actions/runs/52557190226) completed successfully on 29 December 2026: 72 screen checks across 320, 360, 390, 412, 768 and 1440px; zero detected global horizontal overflow. All guest, member and admin test views used synthetic fixture data. The first two runs exposed the undersized 36px mobile password-recovery target, the 761–820px navigation transform conflict, and an invalid timestamp crash in the member Chat view. These were addressed and the third run passed. The screenshot artifact is attached to the successful workflow. This is viewport emulation, not a physical-device or real backend transaction certification.
