# TRILORA on Supabase

This document explains the state of the Supabase project, what was configured through the
connected Supabase integration, and the manual steps that only the account owner can complete.

## 1. Current project

| Field | Value |
| --- | --- |
| Organization (current) | `Ianrex933464's Org` — id/slug `vcwlcfmothxubcrvdiae`, plan `free` |
| Project name | `Ianrex933464's Project` |
| Project ref | `gsgtjmlaaegvapowklgz` |
| Project URL | `https://gsgtjmlaaegvapowklgz.supabase.co` |
| REST endpoint | `https://gsgtjmlaaegvapowklgz.supabase.co/rest/v1` |
| Region / engine | `eu-west-1`, PostgreSQL 17, status `ACTIVE_HEALTHY` |
| Public key used by clients | Publishable key `sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0` |
| Secret key | Stored only in the Supabase dashboard. Never placed in code, APK, IPA or this repository. |

Before any change, the project was inspected: the `public` schema had 0 tables, `auth.users`
had 0 rows and `storage.objects` had 0 rows. No existing table or data was removed, renamed or
overwritten.

## 2. Organization named TRILORA and project transfer (manual)

The connected integration uses OAuth. Supabase answered the create-organization call with:

```
POST /v1/organizations does not support oauth access yet
```

so the organization could not be created by the integration. Do this in the dashboard:

1. Open <https://supabase.com/dashboard> and sign in to the same account.
2. Organization switcher → **New organization**.
3. Name: `TRILORA`. Plan: **Free**. Do not choose Pro, paid add-ons or auto-upgrade.
4. Create it. If Supabase asks for confirmation, complete it in the browser.
5. Open the existing project → **Project Settings → General** → **Transfer project** (or
   organization settings → **Transfer projects**).
6. Select the `TRILORA` organization and confirm. Requirements: you must be an administrator of
   both organizations and the project must not have paid add-ons or a paid plan. A Free project
   qualifies. If the transfer option is unavailable, ask Supabase support to transfer project
   `gsgtjmlaaegvapowklgz` between your organizations. Do **not** create a replacement project.
7. Optional: Project Settings → Integrations → GitHub → connect `Ianrex933464/trilora-social`
   so future migrations in `supabase/migrations/` are tracked in the dashboard.

The website and apps do not depend on the organization name: they use the project URL, so
they keep working during and after the transfer.

## 3. Auth configuration

- Email provider: enabled. Password minimum length: 6.
- **`mailer_autoconfirm` is `true`** and was set through the connected integration. The free
  project had no SMTP server, so email confirmation was impossible; with confirmation required,
  new users could not sign in.
- Consequence: email ownership is not verified on signup until SMTP is configured. To harden:
  add SMTP under Authentication → Emails, then set *Confirm email* on. The
  `on_auth_user_confirmed` trigger sets `profiles.verified = true` when an email is confirmed.
- Password recovery: the website calls GoTrue `/auth/v1/recover`. GoTrue accepts the request,
  but without SMTP the email is not delivered. Configure SMTP before relying on password reset.
- Username login uses `public.resolve_login_email(p_identifier)`: it maps a username or email to
  the Auth email so the client can call the password grant. This lets an anonymous caller map a
  known username to its email. If that trade-off is not acceptable, drop the function and require
  email login (the UI already accepts email in the same field).
- No demo account exists. The old `andrei / trilora2009` login belonged to the legacy Node server
  and is not part of Supabase.

## 4. Database schema

Applied migrations (also stored in `supabase/migrations/`):

1. `20261223100000_trilora_core.sql` — tables, constraints, indexes, triggers, RLS policies,
   grants, three official communities and one announcement.
2. `20261223101000_storage_and_releases.sql` — `trilora-media` bucket and policies, `app_releases` rows.
3. `20261223102000_api_rpc.sql` — `app_state()`, action RPCs and admin RPCs.

Tables:

| Table | Purpose | RLS summary |
| --- | --- | --- |
| `profiles` | Public profile linked 1:1 to `auth.users` | Public read; insert/update own row only; role/verified/vip/username protected by trigger; admins can update any row |
| `follows` | Follower → following | Public read; insert/delete own |
| `friendships` | Friend requests / accepted / blocked | Only the two users involved |
| `posts` | Short status posts (bilingual JSONB text) | Public read; own insert/update/delete; admin moderation |
| `media` | Video/music/image metadata with Storage URL | Public read; own insert/update/delete; admin moderation |
| `comments` | Comments on media | Public read; own insert/update/delete; admin moderation |
| `likes` | One row per user and media **or** post | Public read; own insert/delete |
| `messages` | Private messages | Only sender or recipient can read/update; sender can delete; insert as self |
| `notifications` | Per-user notifications | Own rows only; inserted by triggers/admins |
| `communities` | Groups | Public read; owner/admin write |
| `community_members` | Membership | Public read; join/leave as self; owner/admin can remove |
| `reports` | User reports | Reporter and admins only; admins review |
| `announcements`, `faq`, `rules` | Platform content | Public read when published; admin write |
| `app_releases` | Release catalog for DOWNLOADS | Public read; admin write |

The `community_members` table backs the website/app `groups` list. `app_state()` returns the
same JSON shape the TRILORA UI already used (`users`, `media`, `posts`, `comments`, `messages`,
`groups`, `notifications`, `collections`).

## 5. Storage

- Bucket: `trilora-media`, public read.
- Limit: 6 MB per file; allowed types: JPEG, PNG, WebP, GIF, MP3, M4A, OGG, WAV, MP4, WebM.
- Upload policy: authenticated users only, first path segment must equal `auth.uid()`.
- Update/delete: object owner only.
- Public URL format: `https://gsgtjmlaaegvapowklgz.supabase.co/storage/v1/object/public/trilora-media/<path>`.
- Android and iOS upload real files to this bucket, then register the media row with
  `trilora_register_media`.

## 6. Administration

Promote the first administrator in the SQL editor (Dashboard → SQL Editor):

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

Then the account page shows the admin panel (statistics, user verification).
`admin_list_users()` and `admin_stats()` are `security definer` functions that raise an error for
every non-admin caller.

Moderation SQL examples:

```sql
-- unpublished content
update public.announcements set published = false where id = '...';
-- review a report
update public.reports set status = 'resolved', reviewed_at = now(), reviewed_by = auth.uid() where id = '...';
```

## 7. Free plan checklist

- Organization plan stays `free`; no Pro, no paid add-ons, no auto-upgrade.
- Storage bucket and database are inside the Free tier limits for normal use.
- Optional SMTP is a separate email provider; use a free tier or skip it (recovery email then
  stays unavailable).

## 8. GitHub synchronization

- Repository: `https://github.com/Ianrex933464/trilora-social` (renamed from `trilora`; old links redirect).
- Committed: website adapter, Supabase migrations, `.env.example`, mobile sources, rebuilt APK,
  documentation.
- The Supabase ↔ GitHub integration itself is not enabled from here; it needs the dashboard
  authorization described in step 7 above.
