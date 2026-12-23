# Mobile reference analysis

> **Supabase update (2026-12-23):** TRILORA now uses the existing Supabase project `gsgtjmlaaegvapowklgz` as its backend. This document is retained for the legacy Node/SQLite API and older build notes; see [README](../README.md), [SUPABASE.md](SUPABASE.md) and [API.md](API.md) for current setup. Demo login and the old `api.trilora.example` placeholder are no longer used.

This document records what was available for the original Trilulilu mobile application, what was not
available, and how the TRILORA applications map to the reference.

## 1. Reference binaries: what was actually available

The request mentions supplied IPA and APK files. Searches of this workspace, the home folders and
`/tmp` found **no `.apk` and no `.ipa` file**. Public mirrors were tried for the Android reference:

- The Uptodown page given in the request (`https://trilulilu.ro.uptodown.com/android`) and its
  download links returned HTTP 410 from this build machine.
- APKPure and APKCombo downloads were blocked (HTTP 403).
- The iOS IPA was confirmed by the user as not available: “i dont have the ipa for ios”.

Because of this:

- **No binary inspection was possible**: no decompilation, no manifest dump, no layout/resource
  extraction, no library list, no icon/asset extraction, no runtime test of the original app, no
  measurement of its animations or error messages.
- **Reference basis** is the public listing metadata plus eight public screenshots, saved in
  `research/android-reference/`:
  - `app-01.png` splash
  - `app-02.png` feed
  - `app-03.png` video detail
  - `app-04.jpg` (same content as `app-04.png`) music detail
  - `app-05.png` categories
  - `app-06.png` upload chooser
  - `app-07.png` friends
  - `app-08.png` profile

Listing metadata seen on the download/listing pages (not verified from the binary):

| Field | Value |
| --- | --- |
| Application | Trilulilu (Android) |
| Package | `ro.trilulilu` |
| Version | 2.1.0 |
| Size | 4.6 MB |
| Updated | 16 Aug 2016 |
| Minimum Android | 4.0.3+ |
| Listed SHA-256 | `9e82c09ebc470fa9bfbec9ef5f438dc0cb4a8668a5135e553f9d725ae4b55431` |

The original app was an Android-only reference. Per the user's instruction, the TRILORA iOS app is
inspired by the same Android screens with native UIKit equivalents; there is no iOS IPA to analyze or
distribute.

## 2. Observed reference interface (from the eight screenshots)

Approximate values, read by eye from the screenshots; exact values could not be measured without the
binary.

| # | Screen | Observed structure | Colors / typography |
| --- | --- | --- | --- |
| 1 | Splash | Solid green screen; red top-right badge “Powered by Vodafone”; white chunky lowercase wordmark; tagline; “Developed by tapptitude” at the bottom. | Lime green ~`#8CBF00`, red badge ~`#E02B20`, white bold rounded sans. |
| 2 | Feed (home) | Green action bar with white wordmark and play/list/search icons; three top tabs Feed / Prieteni / Cont with green underline on the active tab; white cards with round avatar, name, status text, image preview, overlay “0 comentarii” + view count; green round rocket button bottom-right; bottom category bar with Toate (active), video, images, music icons. | Green bar, light grey feed background, white cards with thin border, green active accents. |
| 3 | Video detail | Dark page; green header; large video stage with round play button; timeline and time labels; title; like and view counters; uploader avatar, name and outlined “Abonează-te” button; hashtags; “SIMILARE” list with thumbnail, title, duration and views. | Near-black background, white title, grey metadata, green header. |
| 4 | Music detail | Dark page; floating mini-player card at top with cover, title, play and close icons; timeline; title; like/views; uploader + subscribe; hashtags; similar track rows. | Same dark theme; pink/red brand accents. |
| 5 | Categories | Green top bar with back arrow and “Categorii”; outlined list: Toate, Muzică, Film, Haioase (+ Animale, Fail, Wow, Reclame), Kids, Lifestyle, Altele, each with a green line icon. | Green accents on white/light background. |
| 6 | Upload chooser | Green top bar; centered instruction “Postează clipuri video, muzică sau imagini din:”; three columns with icons: Galerie, Cameră, Audio. | Same green bar and white background. |
| 7 | Friends | Green bar with wordmark and search; tabs Feed / Prieteni (active) / Cont; three-column grid of circular avatars with names underneath. | Light grey background, round colored avatars. |
| 8 | Profile | Full-bleed blurred cover; centered large round avatar; white name; stats “66 UPLOAD”, “1 ABONAT”; white section “Încărcate recent” with type tabs Toate / Video / Audio / Imagine; feed card below. | Photo cover with white overlay text; light section below. |

### Screens that were not available as references

The eight screenshots do not show the original login, registration, settings, error dialogs or
password recovery. Their exact original wording and layout are therefore unknown. TRILORA implements
these flows as native screens (see section 4) using the same green-bar / white-card visual language.
No behavior is claimed to match unseen original screens.

### Animations, fonts and exact spacing

The binary was unavailable, so animations, exact font files, exact margins and transition timings
could not be inspected. TRILORA uses:

- system sans-serif bold labels (no original font files),
- 1 dp outlines, 2 dp corners, 5–8 dp card gaps, 44–48 dp action bars, 12–14 sp body text,
- native Android 4.0 transitions and a native UIKit navigation stack on iOS,
- no copied original logos, icons or proprietary assets.

## 3. Reference-to-TRILORA mapping

| Reference screen | TRILORA Android | TRILORA iOS (source only) |
| --- | --- | --- |
| Splash | `SplashActivity` + `activity_splash.xml`: green screen, white `trilora` wordmark, red “Powered by TRILORA” badge, tagline, bottom labels. | `TriloraSplashViewController`: same structure in UIKit. |
| Feed | `MainActivity` feed tab: green bar with search/menu, Feed / Friends / Account tabs, white `FeedCell` cards, round upload button, bottom filter bar (All / Video / Music / Images). | `TriloraMainViewController` + `TriloraFeedCell`: same organization. |
| Video detail | `MediaDetailActivity`: dark page, cover stage, round play toggle, timeline, title, like, views, uploader with Follow, tags, comments and SIMILAR list. | `TriloraMediaDetailViewController`: same layout in UIKit. |
| Music detail | Same `MediaDetailActivity` for `type = music`; cover stage and timeline are shared. | Same `TriloraMediaDetailViewController`. |
| Categories | Bottom filter bar filters the feed by all/video/music/image; categories are not a separate screen because the original list mixed types with sections not present in the new data model. | Same bottom filter concept. |
| Upload chooser | `UploadActivity`: four chooser tiles (Gallery, Camera, Audio, Video), then a form with preview, title, description, category, duration and Publish. | `TriloraUploadViewController`: Gallery and Camera photo uploads; Audio and Video tiles explain the iOS 5 document-picker limitation. |
| Friends | Friends tab: three-column grid of circular avatars and names from followed members (or all other members as suggestions). Tapping opens their profile. | Same as Android in `TriloraMainViewController`. |
| Profile | Account tab: cover gradient, round avatar, name, upload/follower counts, “Recent uploads” and feed cards. | Same as Android, using `CAGradientLayer`. |
| Home / FAQ / Downloads / Rules / Sign up / Log in | HOME = feed tab/logo; FAQ, DOWNLOADS, RULES, SIGN UP / LOG IN via the MENU button; Auth screen also has FAQ / DOWNLOADS / RULES links. | Same navigation through MENU and the Auth screen. |
| Account settings | Account page on the website (email verification, profile edit, admin tools); MENU → Server settings in the app. | Same. |

## 4. TRILORA mobile behavior

- **Same server, new platform**: both apps call only the configured TRILORA API base URL
  (`/api/v1/...`). The default is the placeholder `https://api.trilora.example/api/v1`; every build
  has in-app Server settings to change it. No original Trilulilu host is used or referenced. Any
  entered URL containing “trilulilu” is rejected by the client validator.
- **Auth**: sign in, create account and demo login; Bearer token stored locally; 401 responses clear
  the token and retry as guest.
- **Feed**: media list from the bootstrap document, filtered by type and search text.
- **Detail**: like, follow, comment, similar clips, simulated play timeline for audio/video.
- **Uploads**: Android sends base64 files to `POST /api/v1/media` (JPEG/PNG/WebP/GIF images,
  MP3/M4A/OGG/WAV audio, MP4/WebM video up to 6 MB). iOS uploads JPEG photos from Gallery or Camera
  only.
- **Languages**: English and Romanian in the UI; media titles/descriptions use the API's `en`/`ro`
  objects.
- **Not native in the mobile apps** (available on the website with the same TRILORA account):
  private messaging screens, groups, notifications screen, profile editing, email
  verification/recovery UI, admin panel. The API supports all of these, and both app menus link to
  the website account page. The mobile store already loads the messaging/notification fields from
  `/bootstrap` but does not render dedicated screens for them.

## 5. Legal and branding notes

- TRILORA uses its own name, wordmark, icon and code. The reference screenshots are kept only as
  analysis material in `research/android-reference/` and are not bundled in the apps or website.
- The original app names, logos and Vodafone/tapptitude marks belong to their owners and are not used
  in TRILORA.
- Seed photos in the website/API are from Wikimedia Commons; see credits in the existing project
  documentation and `server/assets/images/CREDITS.md`.
