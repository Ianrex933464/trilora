# TRILORA Desktop 2.0.0

Two separate native Windows apps with the same real TRILORA backend, the same pages, the
same actions and the same classic 2009 browser-style interface. No Electron, no WebView2,
no browser engine.

| Folder | App | OS | Language | Output |
| --- | --- | --- | --- | --- |
| `legacy-go/` | Windows 7/8/8.1 edition | Windows 7 SP1, 8, 8.1 (x86 + x64) | Go 1.20 (pure Go TLS, GDI Win32) | `TRILORA-Windows7-x86.exe`, `TRILORA-Windows7-x64.exe` |
| `modern-rust/` | Windows 10/11 edition | Windows 10, 11 (x64) | Rust (WinHTTP, GDI Win32) | `TRILORA-Windows10-11-x64.exe` |
| `installers/` | TRILORA Setup | Windows 7 SP1–11 | Go 1.20 | `TRILORA-Setup.exe` (installer + uninstaller) |
| `shared-api/` | Contract | — | Markdown/JSON | `API.md`, `endpoints.json`, `ui-strings.json` |

## Features

- 2009 browser shell: native menu bar (File, Edit, View, History, Bookmarks, Tools, Help),
  Back/Forward/Reload/Home, address bar + Go, search box + Search, multi-tab bar (up to 8,
  per-tab history and scroll), bookmarks bar, painted scrollbar, status bar.
- Real TRILORA data: sign in with username or email, register, sign out, feed and posting,
  post likes, media lists (video/music/images), media detail with likes and comments,
  members with follow/unfollow, profiles, private messages (send, mark read), communities
  (join/leave), notifications (mark all read), local search, FAQ, downloads, rules, about.
- Appearance: Light / Dark / System theme, English / Romanian with diacritics, settings in
  `%APPDATA%\TRILORA\settings.ini`, classic non-themed native controls and Tahoma text.
- Async HTTP on a worker thread; results applied on the UI thread via a timer.
- Installer: version/architecture detection, download fallback with SHA-256 verification,
  install to `%LOCALAPPDATA%\TRILORA`, Desktop and Start Menu shortcuts, uninstall entry.

## Build

```bash
# Linux (needs Go 1.20.x, Rust + x86_64-pc-windows-gnu target, x86_64-w64-mingw32-gcc)
CROSS_CC=/path/to/x86_64-w64-mingw32-gcc bash desktop/build.sh

# Windows (Git Bash with Go 1.20.x and Rust MSVC toolchain)
bash desktop/build.sh
```

Outputs go to `dist/windows/desktop-2.0.0/` with `SHA256SUMS.txt` and
`TRILORA-Desktop-2.0.0.zip`, and are copied to `public/downloads/windows/`.

Tests:

```bash
cd desktop/legacy-go && TRILORA_LIVE=1 go test ./...   # logic + live public backend check
cd desktop/modern-rust && cargo test                    # host logic tests
```

## Documentation

- [`docs/windows-compatibility/README.md`](../docs/windows-compatibility/README.md) —
  compatibility matrix, technical limits, TLS notes, privacy, uninstall, build details.
- [`docs/windows-compatibility/TEST-REPORT.md`](../docs/windows-compatibility/TEST-REPORT.md) —
  what was checked, what was not, manual checklist for Windows.
- [`desktop/shared-api/API.md`](shared-api/API.md) — the shared backend and UI contract.

## Honest status

Version 2.0.0 was compiled on Linux and its logic was tested, including a live read of the
real backend through the Go API layer. No Windows machine, Wine or VM was available, so
neither executable nor the installer has been run on Windows yet. See the test report.
