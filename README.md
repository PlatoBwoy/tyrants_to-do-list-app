# Tick: a to-do list web app

Sign up, make lists, add items and tick them off. Your data lives on the server, so it follows you across browsers and devices.

**Live URL:** _add after deploying_ · **Test account:** `judge@example.com` / `JudgePass123!`

## What was built
- **Auth:** email + password sign-up, log in, log out. Sessions persist across refreshes (cookie-based). Signed-out visitors are redirected to `/login`. Clear errors for wrong credentials, duplicate accounts and empty fields.
- **Lists:** create, rename, delete (with confirmation). Each user sees only their own lists.
- **Items:** add, edit, mark done / not done, delete. Done items are struck through and sorted to the bottom. Each list shows its open-item count.
- **Extras:** due dates with overdue highlighting, All / Open / Done filter, "Clear completed", progress bar, automatic dark mode, keyboard-usable controls with screen-reader labels.
- **Responsive:** works on phone and desktop widths.

## Sign-up flow
Sign up → branded confirmation email → click the link → `/confirmed` page → log in. Unconfirmed accounts can't log in, and the sign-up screen offers a "resend email" button.

## Email setup
In Supabase **Authentication > Emails > Confirm signup**, set the subject to `Confirm your Tick account` and paste `supabase/email-templates/confirm-signup.html` as the body. Under **URL Configuration**, set Site URL to your deployed URL (use `http://localhost:3000` while developing). The built-in Supabase mailer is rate-limited, so for real traffic add custom SMTP (Resend, Postmark, SES) under **Authentication > SMTP Settings**.

Already ran the old schema? Run `alter table public.items add column due_date date;`.

## Stack and hosting
Next.js 14 (App Router, TypeScript) · Supabase (Postgres + Auth) · hosted on Vercel.

**Security:** Supabase Auth hashes passwords (bcrypt), so none are stored in plain text. Row Level Security policies in `supabase/schema.sql` make the database itself enforce that a user can only read or change their own rows, so editing URLs or API requests can't reach other users' data. Secrets live in environment variables, not in the repo. Vercel serves everything over HTTPS.

## Run locally
1. `npm install`
2. Create a free project at [supabase.com](https://supabase.com). In **SQL Editor**, run `supabase/schema.sql`.
3. Set up the confirmation email (see **Email setup** below).
4. Copy `.env.example` to `.env.local` and fill in the values from **Project Settings > API**.
5. `npm run dev` and open http://localhost:3000
6. Optional: `npm run seed` creates the test account with sample lists (needs the service role key in `.env.local`).

## Deploy (Vercel)
1. Push this repo to GitHub.
2. In Vercel, **Add New > Project**, import the repo.
3. Add environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Do **not** add the service role key.
4. Deploy. Then in Supabase **Authentication > URL Configuration**, set Site URL to your Vercel URL.
5. Run `npm run seed` locally (pointing at the same Supabase project) to create the test account, then log in on the live URL to check everything.

## Known issues
- No password reset or social login.
- Lists and items are loaded all at once, which is fine for personal use but not for thousands of items.

## Added features
- **Drag-and-drop reordering** of open items (shown when the filter is "All" and search is empty).
- **Search** within a list.
- **Password reset by email**: "Forgot password?" on the login screen → email link → `/reset`. In Supabase **Authentication > Emails > Reset password**, paste `supabase/email-templates/reset-password.html` (subject: `Reset your Tick password`).
- **CI**: GitHub Actions runs a type check and production build on every push (`.github/workflows/ci.yml`).

**Upgrading an existing database** (adds ordering): run
`alter table public.items add column position double precision not null default extract(epoch from clock_timestamp());`
