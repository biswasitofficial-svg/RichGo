# RichGo branded authentication emails

These HTML templates use RichGo's black and blue visual identity.

## Hosted Supabase setup

1. In Supabase Dashboard, open **Authentication → SMTP Settings** and configure a custom SMTP provider.
2. Set the sender name to **RichGo** and use a verified sender address on a domain you control, such as `no-reply@auth.your-domain.com`. Do not use an address you do not own.
3. Open **Authentication → URL Configuration**. Set Site URL to the production RichGo website origin and add the production confirmation/reset URLs to the redirect allow list.
4. Open **Authentication → Email Templates**. Set the Confirm signup subject to **Confirm your RichGo account** and paste `confirmation-email.html` as the body.
5. Set the Recovery subject to **Reset your RichGo password** and paste `recovery-email.html`. If Magic Link is enabled, use `magic-link-email.html`.
6. Send test emails to an inbox you control. Verify the sender display name, button destination and full confirmation/reset flow.

The confirmation template links to RichGo using `{{ .TokenHash }}` and the app's `?auth=confirm` route, rather than showing the Supabase project URL in the email's visible link.

## Important Free-plan limitation

Supabase documentation says projects created on or after June 3, 2026 need custom SMTP (or an Auth Send Email Hook / paid plan) to edit hosted email templates. The RichGo project was created after that date. These templates are committed in GitHub, but hosted Auth settings are not changed automatically by a repository commit. SMTP credentials and permission to update the Supabase Auth settings are still required.

Documentation: https://supabase.com/docs/guides/auth/auth-email-templates
