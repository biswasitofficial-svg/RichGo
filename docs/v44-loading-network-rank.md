# RichGo v44
## Plan
- Distinguish initial loading, completed empty results, and recoverable errors; use page-specific skeletons, reduced-motion support, and clear retry actions.
- Load feed metadata independently of media signing; verify Wallet independently of chat, rankings, and media. Keep balance unavailable until all required reads succeed.
- Keep the existing shell, navigation, upload flow, and genuine reward ledger. Preserve the current route during refresh.
- Calculate the shared network leaderboard by earnings descending, then followers descending, then a stable date/ID tie-break. The legacy position column remains only for compatibility. Do not change earnings or follower records.
- Give admins optional profile and cover image upload for verified network creators. Keep source attribution and require rights to the images. Private storage; only admins may write; authenticated users may read media referenced by a listing.

## Validation
- JavaScript syntax and manifest validated; mock-data headless Chromium tests at 390 × 844 checked initial and completed states for Home, Wallet, Rewards, Profile, Inbox, Notifications, Submissions, Admin Dashboard, Members, Withdrawals and Earnings.
- Tested wallet success before delayed Inbox and missing-earnings failure (no amount/form access), feed metadata before signed images, numeric rank ordering, and admin form with both images and no Position input.
- SQL migration executed against a local Postgres-compatible test database with representative role/schema stubs. Admin image upload, member reference-only read, denied member insert/delete, default compatibility position and invalid path rejection were verified.
- Production Supabase migration 20261227063826 applied successfully and verified: both columns, private bucket, all three policies and existing listing preserved. Production deploy and real-device authenticated upload verification remain separate.
