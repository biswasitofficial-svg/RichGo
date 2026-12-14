# RichGo authentication and email setup

The RichGo frontend now supports:
- Email/password sign-in and sign-up.
- Password confirmation and show/hide controls.
- Email confirmation with resend.
- Forgot-password email and a password-reset screen.
- Branded confirmation and recovery email templates.

## 1. Supabase Auth URL configuration

Open the RichGo Supabase project, then go to **Authentication → URL Configuration**.

Set the Site URL to:

`https://richgo.vercel.app`

Add these Redirect URLs:
- `https://richgo.vercel.app/**`
- `https://richgo-git-feat-richgo-pwa-foundation-biswasitofficial-4716.vercel.app/**`
- `http://localhost:4173/**`

The production and preview URLs must be allow-listed because RichGo sends confirmation and recovery links back to the current app origin.

## 2. Require email confirmation

Open **Authentication → Providers → Email** and make sure:
- Email provider is enabled.
- **Confirm email** is ON.
- Email/password sign-in is enabled.

Hosted Supabase projects normally require confirmation by default, but verify the setting explicitly. Do not turn off email confirmation for production.

## 3. Send email as RichGo from richgo.earn@gmail.com

Supabase's built-in mail service is for testing and restricts delivery to pre-authorized team addresses. To deliver confirmation and recovery messages to all RichGo users, configure a custom SMTP server.

For the Gmail account `richgo.earn@gmail.com`:

1. Open the Google Account for `richgo.earn@gmail.com`.
2. Enable 2-Step Verification.
3. Create a Google **App Password** for RichGo. Do not use the normal Gmail password.
4. In Supabase, open **Authentication → SMTP Settings** and enable custom SMTP.
5. Enter:

| Setting | Value |
|---|---|
| Sender name | `RichGo` |
| Sender email | `richgo.earn@gmail.com` |
| SMTP host | `smtp.gmail.com` |
| SMTP port | `587` |
| SMTP username | `richgo.earn@gmail.com` |
| SMTP password | The Google App Password |

Save the settings and send a test email. Keep the App Password private: do not put it in GitHub, frontend code, or ChatGPT messages.

Gmail SMTP is suitable for initial low-volume testing, but Gmail has sending limits and is not an ideal high-volume transactional mail provider. For a larger public launch, use a dedicated transactional email provider and a verified sending domain.

With custom SMTP configured, the sender will display as **RichGo <richgo.earn@gmail.com>**, rather than Supabase's default sender. The email's verification URL can still contain the Supabase project domain; hiding that domain as well requires configuring a custom Auth domain.

## 4. Customize the email templates

In Supabase, open **Authentication → Email Templates**.

### Confirm signup

- Subject: `Confirm your RichGo email`
- Body: paste the content of `supabase/templates/confirmation.html`

### Reset password

- Subject: `Reset your RichGo password`
- Body: paste the content of `supabase/templates/recovery.html`

Keep the Supabase template variable `{{ .ConfirmationURL }}` intact. It is the secure, single-use action link.

## 5. Test the complete flow

1. Sign up using an email address that is not already registered.
2. Confirm the email arrives from **RichGo <richgo.earn@gmail.com>**.
3. Click the confirmation link and verify that RichGo opens.
4. Sign in with the confirmed account.
5. Sign out, select **Forgot password?**, and request a reset email.
6. Open the reset link on the same browser/device, set a new password, and sign in again.

If emails do not arrive, check Supabase Auth logs, Gmail's Sent folder, spam, SMTP credentials, and the Supabase Auth rate limits.
