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
  inspect all mobile layouts and verify role access. The preview source uses
  the same configured Supabase project as production (see isolation gate
  below); a protected preview login alone does not authorize write testing.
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

[Latest Chromium run](https://github.com/biswasitofficial-svg/RichGo/actions/runs/52558605695) completed successfully on 29 December 2026: 114 screen and interaction checks; 32 code tests passed. Coverage includes search, profile tabs, notifications, creator studio, synthetic photo selection, payout method/fee, admin forms, and public pages. Screen checks ran across 320, 360, 390, 412, 768 and 1440px; zero detected global horizontal overflow. All guest, member and admin test views used synthetic fixture data. The first two runs exposed the undersized 36px mobile password-recovery target, the 761–820px navigation transform conflict, and an invalid timestamp crash in the member Chat view. These were addressed and the third run passed, followed by expanded interaction coverage. [Screenshot artifact](https://github.com/biswasitofficial-svg/RichGo/actions/runs/52558605695/artifacts/18159837828). This is viewport emulation, not a physical-device or real backend transaction certification.

## Staging isolation gate — required before transaction testing

The checked-in `config.js` is identical on main and this QA branch and references the production Supabase project. The client and admin transport both import it directly. A successful Vercel preview deployment or login only establishes frontend availability, not separate Auth, database, Storage, Edge Functions, email or payout services. A read-only Supabase inventory found one project and no development branches under it. Do not assume another staging target exists or write to that project for QA.

1. Provision a clean local Supabase stack or explicitly approve a separate hosted staging project/branch after confirming costs. Never seed it with real user data; apply reviewed migrations and verify required Edge Functions, RLS, Storage policies and auth settings are present. A local stack is preferable for initial testing where Docker/CLI are available.
2. Set an explicit staging-only frontend URL and publishable key; verify each actual request target before allowing writes. Verify Auth, REST/RPC, Storage, Edge Functions, outbound notifications/email and any payout integration all point to isolated services. Use a local mail catcher and a fake/sandbox payout provider; disable actual funds movement. Fail closed if a target is production or unknown. Do not change production config, protection or deployment.
3. Seed two test users (admin and ordinary member) with fictitious records, a synthetic image/video asset, and known wallet baseline. In both a narrow mobile viewport and desktop, verify member login, upload and history; admin review; observable status transitions and a single corresponding reward ledger entry. Verify reloading or retrying the claim cannot create a second reward. Verify that an ordinary member cannot review or approve another user's content or mutate their ledger.
4. With sandbox-only payout and explicit staging balance, verify invalid input and insufficient balance reject, then exercise one mock withdrawal and approval; reconcile ledger and status. Confirm no real email, payout or customer record changed. Verify error/retry and duplicate-request behavior.
5. Record exact commit, environment identity, fixtures, assertions and failed steps, clean up synthetic records, and rerun relevant regressions. Do not claim transaction coverage until these assertions actually pass. Physical-device checks remain a separate gate.

The current protected preview remains **read-only for QA** until backend isolation is positively established. A full local Supabase run has not been performed; the current audit workspace did not have Docker, Supabase CLI or PostgreSQL client installed.


## Installed-app cache QA — 30 December 2026

The 114-check responsive UI suite disables service workers to safely intercept all external traffic, so a distinct 390px Chromium test now exercises the real RichGo worker on a controlled local HTTP fixture. Before the fix, a warmed `/dashboard` and `/privacy` returned old HTML without requesting the server even while online. The new worker uses network-first document navigation, caches refreshed responses before returning them, does not persist query-bearing navigation URLs, and retains offline fallback and cache-first static assets. The browser reproduced the old defect, verified both worker upgrades (v57 → previous QA → fixed QA), nine fresh-document routes, offline cached and uncached routes and reconnection, API-cache exclusion, and unrelated-cache retention.

[Successful run 52682961837](https://github.com/biswasitofficial-svg/RichGo/actions/runs/52682961837): 22 installed-app case assertions including two old-bug reproductions, and the full 114 viewport/interaction checks passed again with zero reported horizontal overflow. [Results and screenshots artifact](https://github.com/biswasitofficial-svg/RichGo/actions/runs/52682961837/artifacts/18212960790). Commit `53d53b67cade3015a9e4a7ac6463d89d96bf77c4`; Vercel preview successful and main still v57 at verification. This proves the worker behavior in Chromium with fixture documents, not physical Android or production backend transactions.
