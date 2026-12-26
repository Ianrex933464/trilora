# Compatibility and firmware report — TRILORA on 2013 Samsung Smart TVs

## Target platform

| Item | Requirement |
| --- | --- |
| TV year | 2013 |
| Model letter | **F** (for example `UE40F6400`, `UE46F8000`, `UN40F6300`) |
| Platform | Samsung Orsay (Legacy Smart TV) |
| SDK style | Samsung Legacy SDK 4.5 HTML/CSS/ES5 widget (`<type>user</type>`) |
| Screen | 1920 × 1080 |
| Control | Samsung remote only |
| App format | Orsay widget folder: `config.xml`, `index.html`, `css/`, `js/`, `images/` |
| USB filesystem | FAT32 |

Not supported: Tizen TVs (2015 and later, J/K/M models), 2012 E-series and
2014 H-series menus, phones, tablets, PCs.

## Model and firmware families

The TRILORA app package is the **same** for all compatible 2013 F-series TVs.
Only the firmware family differs:

| Firmware prefix | Common models | Region | TRILORA package |
| --- | --- | --- | --- |
| `T-MST12DEUC` | F5xxx, F6xxx | Europe | Same widget |
| `T-FXPDEUC` | F7xxx, F8xxx | Europe | Same widget |
| `T-MST12AKUC` | F5xxx, F6xxx | North America | Same widget |
| Other `T-MST12...` / `T-FXP...` | F-series | Other regions | Same widget |

Example official firmware versions seen in Samsung support pages (different
regions and dates have different latest versions): `UE40F6400` on
`T-MST12DEUC` (for example 2130.0), `UE46F8000` on `T-FXPDEUC` (for example
1137.0), `UN40F6300` on `T-MST12AKUC` (for example 2230.0).

TRILORA does **not** require a specific firmware version and does **not** ask
you to downgrade or replace firmware.

## How TRILORA installs: what is documented and what is not

| Method | Status |
| --- | --- |
| Samsung official 2013 developer flow (developer account + laptop web server + IP Setting + App Sync) | Documented by Samsung, but **not used** by this project. |
| USB loading of an unpacked Orsay widget (`TRILORA/` folder on FAT32 USB, shown in More Apps) | **Not documented by Samsung.** It is a legacy Smart Hub loading behaviour observed on many 2013 F-series TVs and used by the SamyGO community and other Orsay apps. |
| SamyGO firmware root (Skype exploit, `SamyGO_usb.zip`, etc.) | **Not used.** TRILORA does not need root, does not modify firmware and does not include any SamyGO files. |

Samsung's developer FAQ says `.wgt` packages cannot be installed by USB. Orsay
apps are not `.wgt`; they are HTML widget folders. The USB loading path above
is the only USB-based way known for this platform without firmware
modification.

## Firmware compatibility — honest limits

**We do not advertise universal compatibility.** Facts:

- Samsung never published a USB app-install procedure for 2013 F-series TVs.
- Community reports show USB widget loading working on several F-series models
  and firmware versions. Reports also show that behaviour differs between
  models and firmware. Some firmwares ignore the USB widget.
- SamyGO's historical F-series notes show how firmware changed over time. The
  old Skype-based root worked below `T-MST12DEUC 1120.0` / `T-FXPDEUC 1118.0`
  and failed on some revisions (for example F6400 1102.1 / 1104.2). Later
  community methods loaded a widget from USB without a developer account on
  models such as UE46F6500 1114.1, UE39F5370 1116.0 and UE40F6640 1113.0.
  These reports are about **rooting**, not about TRILORA, but they show that
  firmware matters. Root is **not** needed for TRILORA.
- The exact model/firmware list where plain (non-root) USB widget loading works
  is not published by Samsung. TRILORA is tested on the app logic in a desktop
  browser; it has **not** been tested on a physical 2013 TV here.

### What to do if your firmware does not load the app from USB

1. Note the exact model code and firmware (`Menu → Support → Contact Samsung`).
2. Try the safe steps in [`USB_INSTALL.md`](USB_INSTALL.md) section 8:
   reinsert in More Apps, FAT32 format, folder name `userwidget`.
3. If it still does not work, **stop**. Do not root the TV, do not downgrade
   firmware and do not disable security features.
4. Ask for a model-specific check. The old IP Setting method is **not** used
   automatically as a fallback. It is only an option if you ask for it.

## No model or firmware detection in the app

The app does **not** detect, read or show the TV model or firmware version. It
uses one common ES5 package and the standard HTML5 player for all 2013
F-series TVs. The connection error screen shows only the error text and the
gateway URL.

## Media capability fallbacks

The app uses the standard HTML5 `<video>` element of the Orsay browser with
the formats that 2013 F-series decoders support:

| Type | Playable formats |
| --- | --- |
| Video | MP4, H.264 (AVC) up to 1080p, AAC audio |
| Music | MP3, M4A (AAC), WAV (PCM) |
| Images | JPEG (fastest), PNG |

Fallbacks:

- Before the stream starts, the focused item's thumbnail is shown as a poster.
- MKV, AVI, HEVC, VP9, 4K, FLAC and similar formats show a clear error box;
  the app stays usable.
- The player shows network, decode and unsupported-format messages, with ENTER
  to retry and RETURN/STOP to leave.
- Radio-style music items use a disc placeholder when there is no video.

See [`PLAYBACK.md`](PLAYBACK.md) for details.

## 2013 TV compatibility mode

The Supabase gateway `trilora-tv` has a compatibility mode made only for the
2013 Samsung Smart TV app. The app turns it on with `TV_COMPAT: true` in
`js/config.js` and adds `?compat=1&tv=2013` to every request.

What the compatibility mode does:

- One GET request returns all content (`?action=compat`). No POST, no custom
  headers and no CORS preflight are needed for browsing.
- The reply is ASCII-only JavaScript: letters such as `ă` are written as
  `\u0103`, so the old Orsay browser does not need UTF-8 decoding.
- The app loads the reply with a JSONP `<script>` tag first. If that fails, it
  tries XMLHttpRequest. The error screen shows both messages and the mode.
- The payload is the same real TRILORA data. The gateway still uses only the
  public publishable key and RLS. No key is on the TV or the USB drive.

Test from any PC:

```
https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv?action=compat&tv=2013&lang=ro&callback=tvcb
```

It must return `tvcb({...,"mode":"compat-2013"});` with HTTP 200.

## HTTPS / TLS limit (unchanged)

The compatibility mode fixes CORS, encoding and transport in the app. It does
**not** add TLS to the TV firmware. Supabase only accepts TLS 1.2 or newer, a
modern cipher suite (ECDHE-GCM) and SNI (the hostname in the TLS handshake).
Some 2013 F-series firmwares do not support one of these. In that case the
connection fails before any request reaches Supabase, and no gateway or app
code can fix it. Check the TV date/time and test the gateway URL in the TV web
browser. See [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).

## Summary table

| Item | Status |
| --- | --- |
| 2013 F-series Orsay app package | Ready, same package for all F-series firmware families |
| USB deployment folder (`usb/`) | Ready |
| Model/firmware detection | Not used — the app does not detect the TV model or firmware |
| Real 2013 TV test | **Not done** in this workspace |
| 2013 TV compatibility mode (`?compat=1`, ASCII JSONP, JSONP first) | On. Gateway reply checked from this workspace (HTTP 200, ASCII-only, JSONP). |
| All firmware versions | **Not guaranteed** — USB loading depends on firmware |
| Firmware modification / root | Not used and not required |
| Laptop IP / sync server | Not used |
