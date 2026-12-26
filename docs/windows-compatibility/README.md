# TRILORA Desktop — Windows compatibility and limitations

Version 2.0.0 of TRILORA Desktop is split into two independent native apps that share the
same real TRILORA backend (Supabase) and the same page/action contract
([`desktop/shared-api/API.md`](../../desktop/shared-api/API.md)).

| Build | Source | Toolchain | Declared target | Runtime-tested on Windows? |
| --- | --- | --- | --- | --- |
| `TRILORA-Windows7-x86.exe` | `desktop/legacy-go` | Go 1.20.14, GOARCH=386, `CGO_ENABLED=0` | Windows 7 SP1, 8, 8.1 (32-bit) | **No** |
| `TRILORA-Windows7-x64.exe` | `desktop/legacy-go` | Go 1.20.14, GOARCH=amd64, `CGO_ENABLED=0` | Windows 7 SP1, 8, 8.1 (64-bit) | **No** |
| `TRILORA-Windows10-11-x64.exe` | `desktop/modern-rust` | Rust stable, target `x86_64-pc-windows-gnu` (MSVC on a Windows host) | Windows 10, 11 (64-bit) | **No** |
| `TRILORA-Setup.exe` | `desktop/installers` | Go 1.20.14, GOARCH=386 | Windows 7 SP1–11 | **No** |

The build machine for version 2.0.0 was a Linux cloud VM with no Windows, no Wine and no
virtual machine. The executables were compiled to Windows PE files and their logic was
tested, but **none of them has been started on a real Windows installation**. Do not treat
the target column above as a tested compatibility statement; it is the design target plus
the toolchain support boundary. A manual test checklist is in
[`TEST-REPORT.md`](TEST-REPORT.md).

## Why two apps and not one webview app

- **Windows 7/8/8.1:** WebView2 is not available, and the modern React website bundle cannot
  run in the Windows 7 MSHTML/IE engine. Electron/Chromium is not allowed for the legacy app
  and modern Chromium builds dropped Windows 7. The legacy app is therefore a native Win32
  program (Go, only `kernel32.dll` imports) that draws TRILORA pages with GDI and talks
  directly to Supabase.
- **Windows 10/11:** the modern app is a native Rust Win32 program (WinHTTP + GDI + native
  controls). It does not use Go, Electron or WebView2 either. It shares the same design and
  the same action contract as the legacy app.

Neither app renders arbitrary websites. The "browser" look (menu bar, toolbar, address bar,
search, tabs, bookmarks bar, status bar, classic controls, blue links, light gray chrome,
gradients) is a native 2009-style shell around TRILORA pages. External addresses and media
file links open in the user's default browser (`ShellExecuteW`). This is the main honest
functional limit: it is a TRILORA browser-styled client, not a general web browser or layout
engine.

## Networking and TLS

| Item | Legacy Go app | Modern Rust app |
| --- | --- | --- |
| HTTP stack | Go `net/http` | WinHTTP |
| TLS | Go `crypto/tls` (own stack), minimum TLS 1.2 | Windows Schannel via WinHTTP, TLS 1.2 explicitly enabled |
| Why | Windows 7 SP1 Schannel lacks the ECDHE-GCM suites that Supabase requires; Go's TLS stack supplies them itself and Uses the Windows certificate store for chain verification | Windows 10/11 Schannel supports TLS 1.2 + ECDHE-GCM |
| 30 s timeout | Yes | Yes (WinHTTP timeouts 15/15/30/30 s) |

Notes:

- Go 1.20 is the last Go release line that officially supports Windows 7 SP1. Windows 7 must
  have Service Pack 1 and current Microsoft root certificate updates so the Go TLS handshake
  can verify the Supabase certificate chain. Without those updates HTTPS fails with a
  network error shown in the status bar. Windows 7 without SP1 is **not supported**.
- The legacy app was built with `CGO_ENABLED=0` and imports only `kernel32.dll`. The Rust app
  imports `KERNEL32`, `USER32`, `GDI32`, `WINHTTP`, `SHELL32`, `ADVAPI32`, `msvcrt`,
  `ntdll`, `bcryptprimitives` and `api-ms-win-core-synch-l1-2-0` — all part of Windows 10/11.
- No proxy configuration UI exists. Go honors `HTTP_PROXY`/`HTTPS_PROXY` environment
  variables; WinHTTP uses the system proxy by default.

## Not supported / not implemented (honest list)

| Item | Status |
| --- | --- |
| Windows 10/11 32-bit (x86) | No build. Setup shows an explanation and stops. |
| Windows 11 ARM64 | No build. Rust could target `aarch64-pc-windows-msvc`, but no ARM64 toolchain or device was available; not built or tested. |
| Windows Vista, XP, 2000 | Not supported. Setup refuses them. |
| Windows 7 without SP1 | Not supported. |
| Uploading media / changing avatar or profile from desktop | Not implemented in the desktop UI (view, post, comment, like, follow, message, communities, notifications, search work). Upload remains available on the website. |
| Playing video/audio or viewing images inside the app | Not implemented; media file links open in the default browser. |
| Rendering external web pages inside the app | Not implemented (no browser engine). External URLs open in the default browser. |
| Address-bar web search engine | Search words search TRILORA content only. |
| Saving the login session to disk | Not implemented. The access token stays in memory; users sign in again after closing the app. Settings (language/theme) are saved. |
| Code signing / installer signing | None. Windows SmartScreen and some antivirus tools may warn on first run. |
| Auto-update | None. Download a new build from the downloads page. |
| Media player codecs, image decoding | None. |
| Installer localization | Installer messages are English only; the apps themselves are EN/RO. |
| High-DPI awareness | Not declared. Windows scales the window; on high-DPI screens text may look scaled/blurry. |
| Read/unread badge refresh timers | None. Data refreshes on navigation actions, Reload (F5), after mutations, and when opening pages; the app does not poll. |
| Multi-instance / single-instance lock | Not implemented; multiple windows are separate processes. |
| Accessibility / screen reader support | Not implemented beyond native edit/button controls. |

## What is implemented in both apps

- **2009 browser shell:** native menu bar with working dropdowns (File, Edit, View, History,
  Bookmarks, Tools, Help), Back / Forward / Reload / Home, editable address bar with Go,
  search box with Search, up to 8 tabs with per-tab history and scroll position, close `x`
  and `+`, bookmarks bar (Home, Video, Music, Images, Members, Messages, Communities, FAQ,
  Downloads, Rules), classic scrollbar, status bar with language and theme toggles.
- **Real backend:** login with username or email, registration, sign out, feed with real
  posts and likes, posting, media lists (video/music/images) and detail with likes +
  comments, members with follow/unfollow, profiles, private messages with send and mark
  read, communities with join/leave, notifications with mark all read, local search, FAQ,
  downloads, rules, about, account.
- **2009 visual style:** light gray/blue gradient chrome, white content, thin 1px borders,
  blue underlined links, colored avatars with initials, blue primary buttons, TRILORA
  green/pink wordmark, Tahoma font, classic (non-themed) native buttons and edit boxes.
- **Themes:** Light, Dark, System (registry `AppsUseLightTheme`; light on Windows 7 where
  the key does not exist).
- **Languages:** English and Romanian with diacritics (233 shared string keys plus bilingual
  FAQ/rules content). Server content uses its EN/RO jsonb fields.
- **Async HTTP:** requests run on a worker thread and results are applied on the UI thread
  through a timer; the window keeps repainting while loading. Only one request runs at a
  time (the toolbar is not disabled; extra clicks are ignored until the current request ends).
- **Installer:** `TRILORA-Setup.exe` detects the Windows version and architecture, picks the
  right build (Rust x64 for Windows 10/11 x64; Go x64 or x86 for Windows 7/8/8.1), downloads
  the build if it is not next to setup, verifies its SHA-256, installs to
  `%LOCALAPPDATA%\TRILORA\TRILORA.exe`, creates Desktop and Start Menu shortcuts, registers
  an uninstall entry (`Uninstall.exe /uninstall`), and starts the app. The installed
  `Uninstall.exe` removes the app, shortcuts and registry entry but keeps
  `%APPDATA%\TRILORA\settings.ini`.

## File locations

| Item | Path |
| --- | --- |
| Installed app | `%LOCALAPPDATA%\TRILORA\TRILORA.exe` |
| Uninstaller | `%LOCALAPPDATA%\TRILORA\Uninstall.exe` |
| Settings | `%APPDATA%\TRILORA\settings.ini` (`lang=en|ro`, `theme=light|dark|system`) |
| Shortcuts | Desktop `TRILORA.lnk`, Start Menu `TRILORA.lnk`, `Uninstall TRILORA.lnk` |
| Uninstall registry key | `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\TRILORA` |

## Source layout

```
desktop/
  legacy-go/        Go 1.20 Win32 app (Windows 7/8/8.1, x86 + x64)
    api.go          HTTP + Supabase contract, bilingual Text, API functions
    state.go        Settings, routing, tabs/history, local search
    strings.go      EN/RO strings, errors, FAQ/rules/downloads content
    win_windows.go  Win32 declarations and small helpers
    main_windows.go App state, jobs, menus, controls, window procedure
    ui_windows.go   GDI canvas, theme, chrome, scrolling, input placement
    pages_windows.go Page renderers (home, media, members, profile, messages, ...)
    api_test.go     Logic tests + live public backend check
  modern-rust/      Rust Win32 app (Windows 10/11 x64)
    src/api.rs      WinHTTP client + Supabase contract
    src/state.rs    Settings, routing, tabs, search, Value helpers + tests
    src/strings.rs  Shared JSON string table loader + FAQ/rules/downloads + tests
    src/platform.rs FFI, App state machine, jobs, menus, window procedure
    src/ui.rs       GDI canvas, theme, chrome
    src/pages.rs    Page renderers
  installers/       TRILORA-Setup.exe (Go 1.20, x86)
  shared-api/       API.md, endpoints.json, ui-strings.json
  build.sh          Reproducible build + tests + packaging
```

## Build

Linux (what produced the 2.0.0 files):

1. Go 1.20.14 on `PATH` (`GO` env overrides the binary).
2. Rust stable + `rustup target add x86_64-pc-windows-gnu`.
3. MinGW-w64 (`x86_64-w64-mingw32-gcc`), or set `CROSS_CC=/path/to/gcc`; set
   `CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER="$CROSS_CC"`.
4. `bash desktop/build.sh` — builds all four executables, runs the logic tests, writes
   `dist/windows/desktop-2.0.0/` with `SHA256SUMS.txt` and
   `TRILORA-Desktop-2.0.0.zip`, and copies the files into `public/downloads/windows/`.

Windows (Git Bash or a `windows-latest` CI runner):

1. Go 1.20.14 and Rust stable (MSVC toolchain).
2. `bash desktop/build.sh` — the script uses `cargo build --release --locked` on the host
   target (`OS=Windows_NT`).

A manual GitHub Actions workflow `.github/workflows/build-desktop.yml` runs the Windows
build and uploads the artifacts and `SHA256SUMS.txt`.

## Why the binaries are not runtime-tested here

The environment has no Windows installation, no Wine and no virtual machine, and installing
Wine or a Windows VM was not possible (no root access, no GUI session). Testing only the
compile step and the platform-independent logic is not the same as testing on Windows. The
test report lists exactly what was checked and what must be checked manually.
