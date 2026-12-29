# RichGo architecture — QA v58

RichGo remains a mobile-first, installable static PWA; no frontend bundler or
runtime framework is required. The app uses one pinned Supabase JS client.
Production deployment remains independent of the QA branch.

## Repository and module map

```
app.js                       Stable PWA bootstrap
config.js                    Public project URL + publishable key
index.html                   HTML entry plus local module/CSS paths
src/
  core/
    app-runtime.mjs           Session lifecycle, orchestration, event dispatch
    state.mjs                 App state and role/view state
    router.mjs                Route snapshots, entry URLs and history storage
    format.mjs                Shared safe escaping, formats, UUID and file sizes
  ui/
    components.mjs            Buttons, cards, status/empty, modal and app frame
    icons.mjs                 Reusable icon library
  styles/
    tokens.css                Semantic color/layout/spacing/touch values
    base.css                  Existing shared and legacy styles
    components.css            Shared focus, layout behavior and mobile rules
    public-pages.css          Public policy/support layout
  features/
    auth/                     Account view/controller
    home/                     Feed styles and journey model
    profile/                  Creator profile view/styles
    inbox/                    Inbox view
    notifications/            Notifications view
    settings/                 Settings view
    wallet/                   Wallet view and payout quote model
    rewards/                  Rewards styles
    studio/                   Detail view, media rules and upload styles
  services/
    supabase-client.mjs        Single auth/data client and admin transport
    query.mjs                  Pagination and read/error helpers
    media-storage.mjs          Signed media cache and resumable uploads
help/ privacy/ terms/         Shared-layout public pages (policy drafts)
supabase/                    Existing migrations, Edge Function and templates
tests/                       Unit/regression and browser viewport tests
.github/workflows/            Validation and QA-only browser workflow
```

The root CSS entrypoints remain small aliases for older cached installs; current
HTML directly loads organized feature styles. The service worker explicitly
pre-caches source modules/assets and network-first fetches all local modules.
Keep new sources in its cache list and refresh/detection list.

## Feature interfaces and boundaries

Pure feature models and UI components should not mutate global state or issue
backend requests. Feature views receive required dependencies explicitly; the
runtime wires them together, dispatches user actions and coordinates async
updates. Shared transport modules own the client, signed URL and resumable
upload behavior. The runtime remains the orchestration and legacy action
controller; continue extracting feature action controllers in reviewed, tested
increments rather than splitting a working flow blindly.

## Backend and security

Supabase provides authentication, PostgreSQL, private media storage and the
`richgo-admin` Edge Function. Preserve existing RLS, authenticated user identity
checks, moderation and transaction-safe reward/payout logic. Client-side User
preview is for presentation only; it is not a different authorization role.
Do not put service-role credentials in the browser. There are 40 applied
migrations; the QA branch adds one proposed index migration for the performance
advisor without applying it to production.

## Testing

```sh
node --input-type=module --check < app.js
find src -name '*.mjs' -print0 | xargs -0 -n1 node --check
node --check sw.js
node tests/publish-ready.test.cjs
```

The dedicated browser workflow executes Chromium at 320, 360, 390, 412, 768 and
1440 CSS-pixel widths against local static assets and mocked Supabase responses.
It does not use real credentials or modify production records. Synthetic UI
coverage cannot establish that production security policies, media transfers,
approvals or payout operations work end to end. Run true role-specific tests on
an authorized preview/staging account and use a safe test payout dataset.

See [UI_COMPONENT_LIBRARY.md](UI_COMPONENT_LIBRARY.md) and [QA_AUDIT_V58.md](QA_AUDIT_V58.md).
