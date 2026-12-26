# TRILORA — Samsung Smart TV 2013 (Orsay / F-series)

A dedicated Samsung Smart TV application for 2013 televisions. It is separate
from the TRILORA website, Android APK and iOS source.

- **Platform:** Samsung Legacy Smart TV, Orsay, 2013 F-series (`<type>user</type>` widget), Legacy SDK 4.5 style.
- **Install:** **USB drive.** Copy the `usb/` folder to a FAT32 USB stick and
  open TRILORA from Smart Hub. No laptop IP address, no sync server, no IP
  Setting.
- **Built with:** HTML, CSS and ES5 JavaScript, Samsung Common API modules
  (`$MANAGER_WIDGET/Common/API/...`), 1920x1080 layout.
- **Backend:** the existing TRILORA Supabase project through a small HTTPS gateway
  (`gateway/index.ts`) with a **compatibility mode for 2013 TVs** (`?compat=1`).
  No Supabase key is stored on the TV or on the USB drive.
- **Control:** Samsung remote only. No mouse, touch or physical keyboard is needed.
- **Look:** 2009-era TV layout: full-screen navy background (no outer frame),
  glossy blue gradient tabs and buttons, square corners, cyan text, bright green
  selection boxes (no glow), left category list, top tabs, thumbnail grid, list
  rows, image viewer. The logo is the TRILORA website wordmark with a small TV
  in the corner.

## What is in this folder

| Path | Purpose |
| --- | --- |
| `config.xml` | Samsung widget manifest (name, version, icons, user type, 1920x1080). |
| `widget.info` | Screen resolution and alpha blending for the Orsay player. |
| `index.html` | App page: frame, tabs, side list, main area, player and status layers. |
| `css/tv.css` | All styles. Fixed 1920x1080 layout for a 16:9 TV. |
| `js/config.js` | Gateway URL, `TV_COMPAT` compatibility flag, version, language, seek step. |
| `js/api.js` | ES5 client for the TRILORA gateway: 2013 compatibility mode (`?compat=1`, JSONP `<script>` first, then `XMLHttpRequest`). |
| `js/player.js` | HTML5 video/audio player for the remote: play, pause, stop, seek. |
| `js/app.js` | Remote key handling, focus navigation, all screens. |
| `images/` | Logo (same as the website, with a TV in the corner), placeholder, four widget icons. |
| `usb/` | **Ready-to-copy USB deployment folder** (app, docs, README, backup zip). |
| `dist/TRILORA_1.1.0.zip` | Packaged widget (same files as `usb/TRILORA/`, zipped). |
| `dist/TRILORA_USB.zip` | Zip of the whole `usb/` folder. |
| `gateway/index.ts` | Supabase Edge Function `trilora-tv` (deployed, source kept here). |
| `tools/build-widget.sh` | Builds `dist/TRILORA_1.1.0.zip`. |
| `tools/build-usb.sh` | Builds `usb/` and `dist/TRILORA_USB.zip`. |
| `tools/make_assets.py` | Regenerates the PNG artwork (optional). |
| `docs/USB_INSTALL.md` | Full USB install tutorial: format, copy, install, uninstall. |
| `docs/USB_UPDATE.md` | USB update and rollback tutorial. |
| `docs/COMPATIBILITY.md` | Models, firmware families, tested limits, fallbacks. |
| `docs/TUTORIAL.md` | USB tutorial: make the USB drive, install on the TV, use the remote. |
| `docs/TROUBLESHOOTING.md` | Installation, HTTPS and playback errors. |
| `docs/PLAYBACK.md` | Supported codecs and TLS notes. |

## Screens

1. **VIDEO** — `Cele mai tari`, `Cele mai recente`, `Categorii`, `Toate videoclipurile`
   and video categories; thumbnail grid with enlarged, green-bordered focused tile and
   caption; video details in the caption; video playback on ENTER.
2. **MUZICĂ** — `Cele mai tari`, `Cele mai recente`, `Categorii`, `Toate melodiile`,
   `Acustic`, `Ambientale`, `Animale`, `Animație`, `Auto-Moto`, `Blues`, `Călătorii`,
   `Clasică`, `Colinde`, `Cultură & Educație`, `Dance`, `Folk`, `Hip-Hop`, `Jazz`,
   `Manele`, `Pop`, `Rock`, `Soundtrack`. Traditional list with title, author, views
   (ascultări) and duration; green selection border.
3. **IMAGINI** — `Populare`, `Recente`, `Categorii`, `Toate imaginile` and categories;
   thumbnail gallery; full-screen image viewer with the image on the left, blue arrows
   and a thumbnail column on the right (like photo 4/4).
4. **CAUTĂ** — left panel with the search box, type buttons (`Video`, `Muzică`,
   `Imagini`, `Utilizatori`) and the pink **CAUTĂ** button (photo 3/4). Text is typed
   with an on-screen keyboard, so no physical keyboard is needed. Results show as a
   thumbnail grid; the focused tile shows a black box with title and views. ENTER opens
   the result.

Focus zones: top tabs → left list → main area. LEFT from the first column returns to the
left list; UP from the first row returns to the tabs; RETURN goes main → side → tabs →
Smart Hub. EXIT closes the app.

## Remote control keys

| Key | Key codes (`Common.API.TVKeyValue`) | Action |
| --- | --- | --- |
| UP / DOWN / LEFT / RIGHT | 29460 / 29461 / 4 / 5 | Move focus (browser test: 38 / 40 / 37 / 39 mapped) |
| ENTER | 29443 (browser: 13) | Open / play / select |
| RETURN | 88 (also 461, 8, 27) | Go back one level; at the top level return to Smart Hub |
| EXIT | 45 | Close the app |
| PLAY | 415 | Play, or pause/resume in the player |
| PAUSE | 19 | Pause |
| STOP | 413 | Stop playback and close the player |
| FAST FORWARD | 417 | Jump forward 10 seconds in the player (also RIGHT) |
| REWIND | 412 | Jump back 10 seconds in the player (also LEFT) |

## Backend and gateway

The TV never calls Supabase directly and never holds a Supabase key.

```
TV app (Orsay, ES5, XMLHttpRequest)
        |  HTTPS GET/POST  ?action=state|login|me
        v
TRILORA TV gateway — Supabase Edge Function "trilora-tv"
https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv
        |  server-side fetch with the public publishable key (RLS applies)
        v
Supabase project gsgtjmlaaegvapowklgz (rest/v1/rpc/app_state, resolve_login_email, auth/v1)
```

Gateway actions:

| Request | Result |
| --- | --- |
| `GET ?action=ping` | `{ ok: true, service: "trilora-tv" }` |
| `GET ?action=state&lang=ro` | `{ ok, users: [...], media: [...] }` — real rows from `public.profiles` and `public.media`, with author, thumbnail URL and media URL made absolute. |
| `GET ?action=compat&tv=2013&callback=name` | **2013 TV compatibility mode.** Same real data, ASCII-only JavaScript (`\uXXXX` for non-ASCII letters), wrapped for JSONP. The TV app uses this by default (`TV_COMPAT: true`). |
| `POST ?action=login` `{identifier, password}` | Signs in with a TRILORA username or email through Supabase Auth. |
| `GET ?action=me` `Authorization: Bearer <token>` | Member profile. |

The app uses `state` for all listings and searches (filtering, sorting by views or date and
category matching run on the TV). The `login` and `me` actions exist for future sign-in UI;
the current screens are read-only browsing and playback. Thumbnails with a relative path
(such as `images/cat-rocker.jpg`) are resolved against the TRILORA website.

Gateway redeploy (only when `gateway/index.ts` changes):

```bash
supabase functions deploy trilora-tv --no-verify-jwt --project-ref gsgtjmlaaegvapowklgz
```

`--no-verify-jwt` is required because the TV sends no Supabase JWT. The function still
uses only the publishable key and RLS.

All GET actions also accept `?callback=name` and answer with `name({...});`
(JSONP). With `TV_COMPAT: true`, the TV app adds `?compat=1&tv=2013` to each
request, tries JSONP first and then XMLHttpRequest. The gateway sends ASCII-only
JavaScript for compatibility mode, so the old Orsay browser needs no CORS and no
UTF-8 decoding. Login still uses XMLHttpRequest only.

## Build the USB package

Requirements: `zip` and `unzip` (Linux, macOS, WSL or Git Bash on Windows).

```bash
cd smart-tv/samsung-2013
bash tools/build-usb.sh
# -> usb/ (copy its CONTENTS to a FAT32 USB root)
# -> dist/TRILORA_USB.zip
```

The script also builds `dist/TRILORA_1.1.0.zip` (the widget package).

## Test in a desktop browser (fast UI check)

Open `index.html` in Chrome or Edge through any static server, for example:

```bash
cd smart-tv/samsung-2013
python3 -m http.server 8080
# open http://127.0.0.1:8080/ in Chrome or Edge
```

Use the arrow keys, Enter and Esc (Esc acts as RETURN). The `$MANAGER_WIDGET` scripts are
missing in a plain browser, so the Samsung Common API is skipped and normal DOM keyboard
events are used. This browser check only tests the UI logic; it does not replace a test on
the TV.

## Install on the TV (USB)

Read [`docs/USB_INSTALL.md`](docs/USB_INSTALL.md) or the picture tutorial
[`docs/TUTORIAL.md`](docs/TUTORIAL.md). Short version:

1. Check the TV is a 2013 F-series model (Menu → Support → Contact Samsung).
2. Format a USB stick as **FAT32**.
3. Copy the **contents** of `usb/` to the USB root: `TRILORA/`, `README.md`,
   `START_HERE.txt`, `docs/`.
4. On the TV: Smart Hub → Apps → **More Apps**.
5. Insert the USB stick. If "New device detected" appears, dismiss it.
6. Wait for **TRILORA** to appear, select it, press **Enter**.
7. Keep the USB stick inserted while you use the app.

No laptop IP, no sync server and no IP Setting are used. If the TV does not show
TRILORA from USB, see [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md). Do not
switch to the old IP Setting method without asking first.

## Version rules

Use the same version in `config.xml`, in `tools/build-widget.sh`, in the docs
file tree and in the website card (`SMART_TV_PACKAGE` in
`src/pages/InfoPages.tsx`).

- Small fix or small change: add `0.0.1`. Example: `1.1.0` → `1.1.1`.
- Medium change (a little big update): add `0.1` and set the last number to 0.
  Example: `1.1.0` → `1.2.0`.
- Big big update (new major version): add `1` and set the other numbers to 0.
  Example: `1.1.0` → `2.0.0`.

Current version: `1.1.0`.

## Update the app

1. Edit the source.
2. Apply the version rules above: change `<ver>` in `config.xml`, `NAME` in
   `tools/build-widget.sh` and the file name in `tools/build-usb.sh`.
3. Run `bash tools/build-usb.sh`.
4. Replace the `TRILORA/` folder on the USB drive with the new one.
5. On the TV: remove and reinsert the USB drive, then open **More Apps → TRILORA**.
6. If the old version starts, delete TRILORA from the app list and reinsert the
   USB drive.
7. For the website: copy `dist/TRILORA_USB.zip` to `public/downloads/TRILORA_USB.zip`
   and update `SMART_TV_PACKAGE` (version, size, SHA-256, date) in
   `src/pages/InfoPages.tsx`.

Full steps: [`docs/USB_UPDATE.md`](docs/USB_UPDATE.md).

## What was checked, and what was not

| Check | Result |
| --- | --- |
| Gateway live on Supabase | `ping` returned `ok`; `state` returned real data from `public.media` and `public.profiles`. |
| App UI in a desktop browser (Chromium, 1920x1080) against the live gateway | Passed before the USB change: loading, tabs, lists, grid, viewer, search, back navigation, audio playback. Re-checked after the USB change and again for 1.1.0: connection with the compat-2013 JSONP reply, new 2009 UI, IMAGINI tab and focused tile. |
| Compatibility mode reply | `?action=compat&tv=2013&callback=tvcb` returned `tvcb({..."mode":"compat-2013"});`, HTTP 200, `application/javascript`, 0 non-ASCII bytes. |
| Widget package build | `dist/TRILORA_1.1.0.zip` built; `config.xml` and `index.html` at the zip root. |
| USB deployment folder | `usb/` built with `TRILORA/` at its root and docs; `dist/TRILORA_USB.zip` built. |
| Real 2013 Samsung TV | **Not tested** — no TV is available here. Do not treat compatibility as confirmed until you test your TV. |
| USB loading on all F-series firmwares | **Not guaranteed** — not an official Samsung feature; see `docs/COMPATIBILITY.md`. |
| Matching legacy emulator (Samsung Smart TV SDK 4.5 / Orsay emulator) | **Not tested** — the emulator was not available here. |
| Video playback codec on the TV | **Not tested** — only audio playback was checked in a browser. |
| HTTPS/TLS from the TV | **Not tested** — depends on the TV firmware. See `docs/PLAYBACK.md`. |
| Remote key codes | Mapped from Samsung SDK documentation and guarded for both Samsung and browser key codes; not tested with a physical remote. |

## Known limits and alternatives

- **Real data only.** The gateway returns what is on the TRILORA server. If the server
  has no videos or music yet, the VIDEO and MUZICĂ lists show an honest empty message.
- **USB is not an official Samsung install path.** Many 2013 F-series TVs load an
  unpacked widget from a FAT32 USB stick; some do not. TRILORA does not root the TV and
  does not change firmware. See `docs/COMPATIBILITY.md`.
- **TLS on the TV.** The app needs the 2013 TV browser to complete an HTTPS connection to
  `gsgtjmlaaegvapowklgz.supabase.co`. If the TV firmware cannot do TLS 1.2, the app shows
  a connection error. No app code can add TLS to the TV firmware.
- **Smart Hub page on the TV.** The exact label can read "Apps", "Samsung Apps" or
  "More Apps" depending on the firmware version.
- **Login UI.** The gateway supports `login` and `me`; the current TV screens do not have
  a sign-in form (the remote on-screen keyboard is used for search). Browsing and
  playback are public, as on the TRILORA website.

## Security

- The publishable Supabase key is public by design and lives only in the gateway.
- No `service_role` / `sb_secret_` key is in the TV app, the gateway, the USB package or
  this repository.
- Row Level Security on Supabase still protects all writes and private data.
- No firmware modification, no root, no unknown scripts.
- The USB package holds only app files. Remove the `TRILORA/` folder to uninstall.
