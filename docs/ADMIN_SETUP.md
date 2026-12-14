# RichGo admin setup

## Promote the first administrator

1. Open RichGo and create an account using the email address that should own the admin account.
2. In Supabase Dashboard, open SQL Editor for project `rsiadqcdewqmagexlffa`.
3. Run the following SQL, replacing the email with the exact account email:

```sql
update public.profiles as p
set role = 'admin', updated_at = now()
from auth.users as u
where u.id = p.id
  and lower(u.email) = lower('admin@example.com');
```

4. Confirm that exactly one row was updated.
5. Sign out of RichGo and sign in again.

Do not add an admin role to user-editable signup metadata. The app reads the role from the protected `profiles.role` database column.

## Admin capabilities

- Create reference tasks, upload a reference video or attach an external video URL.
- Set the reward in BDT and publish or archive tasks.
- Review submitted recreations, add feedback, approve, reject or request a revision.
- Process withdrawal requests and record when an off-platform payment has been made.

## Payment handling

RichGo records withdrawal requests; it does not send money automatically. The admin must verify the payment details and complete the bKash, Nagad or bank transfer outside the app, then mark the request as paid.

## Auth configuration

In Supabase Authentication URL Configuration:
- Set the Site URL to the deployed RichGo frontend URL.
- Add the local development URL and deployed URL to Redirect URLs.
- Keep email confirmation enabled if that is your preferred signup policy.

## Storage

All three buckets are private:
- `reference-videos`
- `submissions`
- `thumbnails`

Members can read published references and upload/read their own submission files. Admin access is controlled through the database-backed admin role and Storage RLS policies.
