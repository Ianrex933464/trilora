# TRILORA

TRILORA is an independent recreation of the classic 2009–2012 Trilulilu-style community:
a website, a native Android app, a native Windows app and an iOS 5+ source app. All clients share one real
**Supabase** backend: accounts, profiles, posts, comments, likes, uploads, messages,
notifications and communities. No original Trilulilu server, account or API is used.

- **Website:** React 19 + Vite 7 + TypeScript, classic green/pink retro design. Top tabs:
  HOME · FAQ · DOWNLOADS · RULES · SIGN UP / LOG IN. The browser talks directly to Supabase
  (Auth + PostgREST + Storage) with the public publishable key only.
- **Backend:** existing Supabase project `gsgtjmlaaegvapowklgz`
  (`https://gsgtjmlaaegvapowklgz.supabase.co`), region `eu-west-1`, FREE plan.
  PostgreSQL tables, Row Level Security policies, triggers, RPC functions and a public
  `trilora-media` Storage bucket (6 MB limit).
- **Android:** native Java app, Android 4.0+ (minSdk 14, targetSdk 34), signed APK included.
  Connected directly to the same Supabase project.
- **Windows (Desktop 2.0.0):** two separate native Win32 apps in [`desktop/`](desktop/README.md),
  both with a classic 2009 browser-style interface and the same real backend. `desktop/legacy-go/`
  is the Go 1.20 build for Windows 7 SP1/8/8.1 (x86 + x64); `desktop/modern-rust/` is the Rust
  build for Windows 10/11 (x64). `desktop/installers/` builds TRILORA Setup. No Electron,
  WebView2 or browser engine is used. See [`docs/windows-compatibility/`](docs/windows-compatibility/README.md)
  for the compatibility matrix, limits and the honest test report.
- **iOS:** native Objective-C / UIKit source for iOS 5+, **source only** — no Mac/Xcode or
  Apple signing identity was available, so no IPA was compiled and no IPA is offered.
  Jailbroken iOS 5+ devices can add the TRILORA repo `https://ianrex933464.github.io/trilora-social/repo/`
  in Cydia, Sileo or Zebra. The tweak package downloads the TRILORA app and adds a Home Screen icon.
- **GitHub:** `https://github.com/Ianrex933464/trilora-social` (branch `main`).
- **GitHub Pages:** `https://ianrex933464.github.io/trilora-social/` — deployed by
  `.github/workflows/deploy-pages.yml`. Relative asset paths in `vite.config.ts` and
  `index.html` let the same build run at a domain root and in a project subfolder.
- **Release:** `https://github.com/Ianrex933464/trilora-social/releases/tag/v1.0.0`.

## Supabase status (read this first)

| Item | Status |
| --- | --- |
| Existing project inspected | Done: `Ianrex933464's Project`, ref `gsgtjmlaaegvapowklgz`, status `ACTIVE_HEALTHY`, Free plan, public schema was empty, no user data existed. |
| TRILORA organization created | **Not done — needs your authorization.** The connected Supabase integration uses OAuth; `POST /v1/organizations` answered *"does not support oauth access yet"*. Create the organization in the dashboard (Free plan), then transfer the project. Exact steps: [`docs/SUPABASE.md`](docs/SUPABASE.md). |
| Existing project associated with TRILORA org | **Pending the manual transfer.** No tool for project transfer exists in the connected integration. The project is still in your Free organization `Ianrex933464's Org`. |
| Project URL configured | Done: website `.env` / `.env.example`, Android `Prefs.java`, iOS `TriloraConfig.m`, SQL `app_releases`. |
| Publishable key configured | Done: `sb_publishable_…` only. The secret / service_role key is not in the website, APK, iOS source or repository. |
| API connectivity | Checked: signup, password login, username login, state read, posts, likes, comments, follows, messages, groups, notifications, RLS guest restrictions, releases. 11/11 API checks passed. |
| Free plan active | Yes: organization `Ianrex933464's Org` reports `plan: free`; no add-ons, no upgrade. |
| Existing data deleted | None existed (empty public schema, 0 auth users). Only test rows created during verification were removed. |
| Auth email confirmation | Disabled (`mailer_autoconfirm: true`) because the free project has no SMTP configured. Without it, registrations could not sign in. |
| GitHub repository | Renamed to `trilora-social`; database migrations, configuration examples, updated website and mobile sources are committed there. |

## What was verified, and what was not

| Check | Result |
| --- | --- |
| `npm run build` (TypeScript + Vite) | Passed; output in `dist/web/`. |
| Website in browser against Supabase | Registration, username login, posts, group join, releases/download links worked with no console errors. Login redirects to the community home. |
| Supabase RPC / RLS checks | `node /tmp/test-supabase.mjs` (not committed): 11 checks passed, including anonymous write blocked and private messages hidden from guests. |
| Android APK build | Compiled, aligned and signed with JDK 17 + Android SDK 34. `sdkVersion 14`, `targetSdkVersion 34`, signature verified. Server locked to the official TRILORA Supabase project. APK: 112,980 bytes, SHA-256 `e2bb40935ed00b3d21088bf0216bfb235e2a42f531e94e45cefa6f77c9a96607`. |
| Android runtime on a device/emulator | **Not tested** — no Android emulator or device was available. |
| Windows executables (Desktop 2.0.0) | Go 1.20 x86/x64, Rust x64 and setup launcher compiled as PE32/PE32+ GUI files; Go and Rust logic tests pass (incl. live `app_state` from the Go API layer). Runtime behavior on Windows **not tested** — see `docs/windows-compatibility/TEST-REPORT.md`. |
| iOS build / IPA | **Not possible** — Linux VM, no Xcode/macOS/Apple signing identity. Objective-C source was updated but not compiled. |
| Email delivery (confirmation / password reset) | **Not configured** — no SMTP provider exists on the free project. Password reset emails need SMTP in the Supabase dashboard. |
| Original APK/IPA analysis | Not possible — no supplied binaries. Reference: 8 screenshots of the old Android app. |

## Quick start (website)

Requirements: Node 22+ (Node 24 recommended), npm.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # production build in dist/web/
```

`.env` (local) or `.env.example` holds the public Supabase configuration:

```ini
VITE_SUPABASE_URL=https://gsgtjmlaaegvapowklgz.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0
```

The publishable key is designed to be public; Row Level Security protects the data.
Never add `sb_secret_…` or a `service_role` key to the browser, mobile apps or repository.

Create an account on the website (`#/account`) and use the same account in the mobile apps.
There is no demo account.

## Backend layout

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261223100000_trilora_core.sql` | 16 tables: profiles, follows, friendships, posts, media, comments, likes, messages, notifications, communities, community_members, reports, announcements, faq, rules, app_releases; triggers for profiles, notifications, timestamps; RLS on every table; seed communities and announcement. |
| `supabase/migrations/20261223101000_storage_and_releases.sql` | `trilora-media` bucket (public read, authenticated upload to own folder, 6 MB) and release catalog. |
| `supabase/migrations/20261223102000_api_rpc.sql` | `app_state()`, action RPCs (`trilora_add_post`, `trilora_toggle_media_like`, `trilora_add_comment`, `trilora_toggle_follow`, `trilora_send_message`, `trilora_mark_conversation_read`, `trilora_mark_notifications_read`, `trilora_toggle_community`, `trilora_register_media`, `trilora_toggle_post_like`) and admin RPCs (`admin_list_users`, `admin_stats`). |
| `docs/SUPABASE.md` | Supabase setup, RLS summary, admin promotion, organization and transfer checklist, SMTP notes. |
| `docs/API.md` | Endpoint reference (Auth, PostgREST RPC, Storage) with curl examples. |
| `src/api.ts` | Website adapter: Supabase Auth sessions, state loading via `app_state`, action RPCs, Storage upload, releases. |
| `apps/android/` | Native Android source, resources, `build.sh`; APK in `dist/android/`. |
| `apps/windows/` | Previous 1.0.x Windows sources (Go win7, Rust win10, setup), kept for history. |
| `desktop/` | TRILORA Desktop 2.0.0: `legacy-go/` (Windows 7/8/8.1), `modern-rust/` (Windows 10/11), `installers/`, `shared-api/` and `build.sh`; build in `dist/windows/desktop-2.0.0/`. |
| `docs/windows-compatibility/` | Windows compatibility matrix, technical limits, TLS notes and the honest test report. |
| `apps/ios/` | Native iOS 5+ Objective-C source and `build.sh`. |
| `server/` | Legacy zero-dependency Node/SQLite API retained for reference only. It is **not** used by the current website or apps. |

## Auth model

- Supabase Auth email + password accounts. Registration collects username, display name, email and password.
- Login accepts username or email: the `resolve_login_email` RPC maps a username to the Auth email, then Supabase Auth verifies the password. Remove that function and require email sign-in if username-to-email lookup is not acceptable for you.
- Sessions are Supabase JWT access tokens with refresh tokens, stored in the browser (`localStorage`, key `trilora:supabase:session:v1`) or device preferences.
- New accounts get a profile and a welcome notification from the `on_auth_user_created` trigger. Likes, comments, follows and messages create notifications by trigger.
- The first admin can be promoted in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

Admins can open the admin panel on the account page and manage announcements, FAQ, rules, reports, releases and communities. Profile role/verification fields are protected by a trigger.

## Mobile apps

- **Android APK:** `dist/android/trilora-android-1.0.0.apk`. Supabase project is built into `Prefs.java` and locked; the app has no server-change control and ignores old saved server values. Only the publishable key is embedded.
- **iOS:** `apps/ios/` — build on macOS with Xcode (`apps/ios/build.sh`). Default Supabase project is built into `TriloraConfig.m`; configurable from Server settings.
- Both apps use the same Supabase Auth, `app_state` RPC and action RPCs as the website, so accounts, profiles, posts, comments, likes, messages and communities are shared.
- Legacy system support: Android 4.0+ (minSdk 14) and iOS 5.0+. TLS 1.2 is enabled where the device supports it; very old devices with TLS 1.0 only cannot reach Supabase over HTTPS.
- Mobile feature scope: feed, sign in/register, media detail with comments/likes/follows, profile/account view, uploads (file upload to Storage), downloads/info tabs. Messaging, groups, notifications and full account editing remain available on the website with the same account.

## Windows desktop apps (2.0.0)

- **Builds:** `dist/windows/desktop-2.0.0/` contains `TRILORA-Setup.exe`, `TRILORA-Windows7-x86.exe`, `TRILORA-Windows7-x64.exe`, `TRILORA-Windows10-11-x64.exe`, `TRILORA-Desktop-2.0.0.zip` and `SHA256SUMS.txt`.
- **Windows 7 SP1/8/8.1:** `TRILORA-Windows7-x86.exe` and `TRILORA-Windows7-x64.exe` are the Go 1.20 build (`desktop/legacy-go/`), CGO disabled, imports only `kernel32.dll`, own TLS 1.2 stack (not Schannel).
- **Windows 10/11 (x64):** `TRILORA-Windows10-11-x64.exe` is the Rust build (`desktop/modern-rust/`), WinHTTP + GDI + native controls.
- **Interface:** 2009 browser shell (menu bar, toolbar with Back/Forward/Reload/Home, address bar, search, tabs, bookmarks bar, scrollbar, status bar) around real TRILORA pages: feed and post composer, post likes, media lists/details with likes and comments, members and follow, profiles, messages, communities, notifications, search, FAQ/downloads/rules/about/account. Light/Dark/System themes and EN/RO with diacritics. No WebView2 or browser engine: external pages and media files open in the default browser.
- **Setup:** `TRILORA-Setup.exe` detects the Windows version and architecture, installs the right build to `%LOCALAPPDATA%\TRILORA`, creates shortcuts, registers an uninstaller (`Uninstall.exe /uninstall`) and can download the build with SHA-256 verification when it is not next to setup. Windows 10/11 32-bit and Windows 11 ARM64 are not built.
- **Published:** the website DOWNLOADS page shows the 2.0.0 setup, the three builds and the ZIP bundle from Supabase `public.app_releases`; files are also in `public/downloads/windows/`.
- **Honest status:** both apps and the installer were compiled on Linux and the logic/API layer was tested, but **no Windows machine, Wine or VM was available, so none of the executables or the installer has been run on Windows yet**. See [`docs/windows-compatibility/TEST-REPORT.md`](docs/windows-compatibility/TEST-REPORT.md) for the checks done and the manual checklist.
- The previous 1.0.x sources stay in `apps/windows/` for reference. The shared backend/UI contract is in [`desktop/shared-api/API.md`](desktop/shared-api/API.md).

## Known limits

- No SMTP mailer is configured in the Supabase project: confirmation emails and password-recovery emails are not delivered. Password reset through the UI needs SMTP (or a custom auth hook) before it is complete.
- The organization named TRILORA and the project transfer must be completed in the Supabase dashboard by the account owner (see `docs/SUPABASE.md`).
- The Supabase GitHub integration (auto-applying migrations from the repo) needs one-time authorization in the dashboard; migrations are already applied to the live project and stored in the repo.
- The website media upload form publishes metadata with one of the built-in covers; raw file picking to Storage is implemented in the API adapter and used by the mobile apps.
- `faq` and `rules` tables exist with RLS and admin write policies, but the public FAQ/RULES pages currently show the built-in bilingual content.
- The Android APK was compiled and signed but not run on a device or emulator. The iOS app was not compiled.
- `server/index.mjs` is the earlier local API and is not connected to Supabase; do not run it as the production backend.
