# TRILORA

TRILORA is a working, independent recreation of the classic 2009–2012 Trilulilu-style community:
a website, its own API backend, a native Android app and an iOS 5+ source app. It uses only TRILORA
branding, accounts, database, uploads and APIs. No original Trilulilu server, account or private API
is used.

- **Website:** React 19 + Vite 7 + TypeScript, classic green/pink retro design, five required top
  tabs: HOME · FAQ · DOWNLOADS · RULES · SIGN UP / LOG IN.
- **Backend:** zero-dependency Node.js 24 ESM server (`server/index.mjs`) using `node:sqlite`,
  scrypt password hashing, Bearer sessions, uploads, messaging, notifications, groups, admin tools
  and release metadata.
- **Android:** native Java app, Android 4.0+ (minSdk 14, targetSdk 34), signed APK included.
- **iOS:** native Objective-C / UIKit source for iOS 5+, **source only** — no Mac/Xcode or Apple
  signing identity was available, so no IPA was compiled and no IPA is offered for download.
- **GitHub:** `https://github.com/Ianrex933464/trilora` (branch `main`).

## Read this first: what was and was not verified

This project was built in a Linux VM. Some acceptance items could not be fully verified:

| # | Acceptance item | Status |
| --- | --- | --- |
| 1 | Supplied IPA and APK analyzed | **Not possible.** No `.apk` or `.ipa` was present in the workspace or supplied files. Public mirror downloads (Uptodown 410, APKPure/APKCombo 403) failed. Analysis is based on eight public screenshots and listing metadata; see `docs/MOBILE_ANALYSIS.md`. |
| 2 | Mobile apps reproduce the reference experience | Android: native implementation built, signed and verified statically; **not launched on a device/emulator**. iOS: source implements the same screens; **not compiled or run**. |
| 3 | TRILORA has its own independent backend | **Yes.** `server/index.mjs`; `node server/test-api.mjs` passes 53 checks. |
| 4 | No original Trilulilu server dependency remains | **Yes.** No original server address is used by website, server or apps; client server-URL validation even rejects URLs containing “trilulilu”. |
| 5 | Website has all five required tabs | **Yes, checked in the browser** (English and Romanian), plus `/account`, `/faq`, `/downloads`, `/rules`. |
| 6 | APK download works | **Yes.** `/downloads/trilora-android-1.0.0.apk` was downloaded through the Vite proxy and the API; Content-Type `application/vnd.android.package-archive`, 112,980 bytes, SHA-256 matches. Website DOWNLOADS page shows the real button with a working relative link. |
| 7 | IPA download works where signing permits | **Not applicable here.** No Apple signing capability exists in this environment. The iOS card hides the download button and explains why; source is provided. |
| 8 | Registration works | **Yes, checked** through API tests and the website account page (`browser_test` account created, redirected home, verify banner shown). |
| 9 | Login works | **Yes, checked** via website account page (demo `andrei` login redirected to home; session survived reload) and API tests. |
| 10 | User accounts synchronize between devices | **API-level yes:** cross-client sync test with admin passes; website and apps share `/api/v1` and the state payload. **App-to-website sync on real devices was not tested** (no device/emulator). |
| 11 | Light and dark themes work | **Website checked** (theme switch toggles `data-theme="dark"` and back). Mobile styling includes a dark media page; not runtime-tested. |
| 12 | Romanian and English work | **Website checked** (RO top tabs and headings switch correctly, then back to EN). Android has `values`/`values-ro`; iOS has `TR(en, ro)` helpers; mobile translations not runtime-tested. |
| 13 | Historical 2009–2012 design inspiration is preserved | **Yes.** Existing retro direction, `HISTORICAL_RESEARCH.md`, green/pink branding and classic card layout; mobile uses the original app's observed structure. |

Other honest limits:

- The Android APK was **not installed on a phone or emulator**; uploads, pickers, network calls and UI
  behavior on a real device still need a device test.
- The iOS source was **not compiled** with clang/Xcode; it is a careful iOS 5 API implementation and
  build script, not a verified binary.
- Mobile apps do not have native screens for messaging, groups, notifications, profile editing,
  verification/recovery or admin; those work on the website with the same TRILORA account.
- Playback in both apps is a simulated timeline; the website's playback behavior is unchanged.
- The default mobile API URL is the placeholder `https://api.trilora.example/api/v1`, configurable at
  runtime in app settings. Replace it with your production domain before a public release.

## Repository layout

| Path | Contents |
| --- | --- |
| `src/`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `package.json` | TRILORA website. |
| `server/index.mjs` | Independent TRILORA API server (Node 24, built-in SQLite). |
| `server/seed.json`, `server/assets/` | Seed data, local seed images and credits. |
| `server/releases.json` | Release metadata used by `/api/v1/releases` and DOWNLOADS. |
| `server/downloads/trilora-android-1.0.0.apk` | Official signed APK served for downloads. |
| `server/test-api.mjs` | 53-check API integration test. |
| `apps/android/` | Native Android Java source, resources, icons, `build.sh`, README. |
| `apps/ios/` | Native Objective-C iOS 5+ source, `Info.plist`, icons, `build.sh`, README. |
| `dist/android/trilora-android-1.0.0.apk` | Built APK (same file as `server/downloads/`). |
| `public/` | Static website assets, images, copy of the APK, prior research deliverables. |
| `docs/` | `API.md`, `SERVER_SETUP.md`, `MOBILE_ANALYSIS.md`, `BUILD_ANDROID.md`, `IOS.md`. |
| `research/` | Public reference screenshots (`android-reference/app-*.png`), earlier historical research, browser check screenshots. |
| `HISTORICAL_RESEARCH.md` | Earlier 2009–2012 Trilulilu historical/design research. |
| `.gitignore` | Excludes dependencies, build intermediates, runtime DB/uploads, keystores and temp files. |

## Quick start

Requirements: Node 24+ (for `node:sqlite`).

```bash
# 1. Start the independent TRILORA API (default http://0.0.0.0:8787)
node server/index.mjs

# 2. Start the website dev server in another terminal (proxies /api, /downloads, /uploads to :8787)
npm ci
npm run dev
# open http://localhost:3000
```

Demo accounts: `andrei` / `trilora2009` (administrator) and other seeded members with the same demo
password. The demo login is on by default for local use; disable it in production.

Website production build:

```bash
VITE_API_BASE=https://api.trilora.example/api/v1 npm run build   # output in dist/web/
```

The API can also serve the built website when `TRILORA_SERVE_WEB=1`.

## API and server configuration

- Every client uses the same versioned API prefix `/api/v1`. Example production base:
  `https://api.trilora.example/api/v1` — **replace the example domain with your real domain**.
- The website reads `VITE_API_BASE` at build time; in development it uses the relative `/api/v1` with
  the Vite proxy (`TRILORA_API_TARGET` overrides the proxy target).
- Android and iOS store a configurable server URL in app settings (`MENU → Server settings`), default
  `https://api.trilora.example/api/v1`, and send `Authorization: Bearer <token>` for authenticated
  requests.
- Full endpoint list, request bodies and response shapes: [`docs/API.md`](docs/API.md).
- Environment variables, HTTPS reverse proxy, systemd, backups and production checklist:
  [`docs/SERVER_SETUP.md`](docs/SERVER_SETUP.md).

## Website navigation

Top strip on every page (English / Romanian):

1. **HOME** — community homepage with feed, featured content, popular uploads, latest members and
   sign-in access.
2. **FAQ** — 20-question FAQ covering registration, account management, uploads, playback, profiles,
   messaging, app installation and password recovery (`#/faq`).
3. **DOWNLOADS** — official Android and iOS section with version, size, date, supported systems,
   instructions, release notes and version history (`#/downloads`). Download buttons appear only when
   `available` is true in `/api/v1/releases`.
4. **RULES** — community rules, privacy, acceptable behavior, copyright and moderation (`#/rules`).
5. **SIGN UP / LOG IN** — dedicated account page (`#/account`) with sign in, create account, demo
   login, password recovery, email verification and an authenticated dashboard (profile editor,
   verification status, admin panel for admins). Successful login redirects to the community
   homepage.

Light/dark theme and English/Romanian switches are in the header on every page.

## Android app

- Source: `apps/android/src/ro/trilora/mobile/` (Java), `apps/android/res/` (layouts, classic theme,
  strings in English and Romanian, icons).
- Package `ro.trilora.mobile`, version `1.0.0`, minSdk `14` (Android 4.0), target/compile SDK `34`.
- Native screens: splash, feed (Feed / Friends / Account tabs, white cards, bottom category filter,
  round upload button), dark media detail (simulated timeline, like, follow, comments, similar),
  friends grid, profile cover with recent uploads, native upload screen (Gallery, Camera, Audio,
  Video), auth (sign in / register / demo), server settings, FAQ, Downloads, Rules and account
  summary.
- Built APK: `dist/android/trilora-android-1.0.0.apk` (also `server/downloads/` and
  `public/downloads/`).
  - Size: **112,980 bytes**
  - SHA-256: **`e6b638c7771e1a6a9fb138bfcac6622992c15a658fba4286de316715b1904556`**
  - Verified with `apksigner verify --verbose`: v1 (JAR), v2 and v3 signatures verify; `aapt2 dump
    badging`: `package ro.trilora.mobile`, `sdkVersion:'14'`, `targetSdkVersion:'34'`,
    `launchable-activity .SplashActivity`.
- Build, signing, publishing and install steps: [`docs/BUILD_ANDROID.md`](docs/BUILD_ANDROID.md).
- **Not run on an emulator or physical device in this workspace.**

## iOS app (source only)

- Source: `apps/ios/TRILORA/` (Objective-C, ARC, UIKit, iOS 5-compatible APIs), `apps/ios/Info.plist`
  (`MinimumOSVersion 5.0`, bundle id `ro.trilora.mobile`), icons and `apps/ios/build.sh`.
- Screens mirror the Android reference: splash, feed with tabs, friends grid, profile, dark detail,
  auth, photo upload, FAQ, Downloads, Rules, account and server settings; English/Romanian helper.
- **No IPA is included.** Building and signing an IPA needs macOS with Xcode plus an Apple
  certificate and provisioning profile, which this Linux environment does not have. The iOS card in
  DOWNLOADS hides the button and links to the source instead.
- `build.sh` was only syntax-checked (`bash -n`); clang compilation/UIKit runtime are unverified.
- iOS 5 device builds also need a legacy Xcode/iOS SDK with an armv7 slice; modern Xcode can compile
  the same source for arm64/newer iOS with deployment target 5.0.
- Details and limitations: [`docs/IOS.md`](docs/IOS.md), [`apps/ios/README.md`](apps/ios/README.md).

## Downloads and releases

- Android: `/downloads/trilora-android-1.0.0.apk` (served by `server/index.mjs`, copied to
  `server/downloads/`), listed with size, SHA-256 and release notes.
- iOS: not offered until a signed IPA exists; `server/releases.json` holds the reason, source link
  and installation/signing instructions.
- Version history is in `server/releases.json` (`history`) and shown on the website and mobile
  Downloads screens.
- Before release, change the example domain `api.trilora.example` in reverse-proxy config, server
  `TRILORA_PUBLIC_URL`, website build and (if you want it out of the binary) the mobile default URL.

## Seed data, credits and licences

- Seed content is TRILORA demo data converted from the website seed (`server/seed.json`).
- Seed photographs come from Wikimedia Commons and other credited sources; see the existing
  credits in `server/assets/images/CREDITS.md` and `HISTORICAL_RESEARCH.md`.
- The original Trilulilu names, logos, screenshots and marks belong to their respective owners.
  Reference screenshots in `research/` are kept only as analysis material and are not used as app
  assets.
- This repository contains code and demo content created for TRILORA; review third-party photo
  licences before a public production launch.
