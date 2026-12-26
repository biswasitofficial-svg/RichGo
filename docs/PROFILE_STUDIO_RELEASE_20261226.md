# RichGo profile and studio release

The user interface includes an icon-only fixed dock; the pink–orange brand accent; a Home feed of published positive-reward tasks; consistent uncropped square presentation for photo uploads; a direction-sensitive header; profile wallet, earned amount, true rank, created/recreated/approved counts, private history and saved library; an editable name, private avatar and cover; a simplified chat and transparent composer; and consistent member/admin photo and video upload dialogs.

## Backend handoff (owner manages Supabase)
The migration is `supabase/migrations/20261226143306_richgo_profile_media_saved_rank.sql`. Apply it only to the original RichGo project after confirming the project's schema and the intended deployment. It creates an owner-private profile-media bucket, owner-only bookmarks, a caller-only rank function and narrow storage/publish permissions for zero-reward member photos. It does not modify payment or reward approval flows. Existing beta name/avatar functionality remains available where configured.
- The frontend checks whether the new schema is available. It never displays invented saved items or a fake rank. Cover and bookmarks remain unavailable until the migration is applied. Private signed media URLs are obtained through the authenticated user's own session.
- A member's original zero-reward photo/video lives in Profile → Created; only genuine positive-reward tasks appear in the Home feed. Admin reference photo/video uploads still require a real reward to publish.
- No live Supabase schema changes were made by this release. The connected tools were presenting a different account; do not apply the migration to that account.

## Verification
JavaScript syntax and service worker checks; five viewport sizes; reference-task search/filter/recreate; header collapse/reveal; uniform square photo frames; fixed icon hover; profile history, wallet, library and edit dialog; no fake leaderboard creators; bookmark and upload-dialog interactions on synthetic test data; SQL/RLS checks in a local isolated Postgres-compatible test fixture. No real account media or orders were uploaded during testing.
