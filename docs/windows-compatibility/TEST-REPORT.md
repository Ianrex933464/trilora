# TRILORA Desktop 2.0.0 — test report

Date: 2026-12-26
Environment: Ubuntu 24.04 (Linux x86_64 cloud VM), no Windows, no Wine, no VM, no root.
Toolchains: Go 1.20.14 (`linux/amd64` host, cross-compiling to `windows/386` and
`windows/amd64`), Rust stable (`x86_64-unknown-linux-gnu` host, target
`x86_64-pc-windows-gnu`), MinGW-w64 GCC 13 (win32/posix runtime packages extracted from
Ubuntu 24.04 `.deb` files into `/tmp`).

## Artifacts built

| File | Size (bytes) | SHA-256 |
| --- | --- | --- |
| `TRILORA-Windows7-x86.exe` | 5,231,104 | `ebb27ede8ab1fa9527660bfd47eb756cc1624cc01a92db7362bff7d0691ceb91` |
| `TRILORA-Windows7-x64.exe` | 5,361,664 | `79aae20e6e70891d692fdce3ebaa7df04fc69bd7c6f0a0b74c57fff73d091fdb` |
| `TRILORA-Windows10-11-x64.exe` | 547,840 | `1a4a282bf2eae0a8d07cab7b880b4a2ade98e22a56e76de501a3b4ad923a6894` |
| `TRILORA-Setup.exe` | 4,752,896 | `4eff751b437b52e00278c98eb2d99c1a932bc89e0f5e95109cd9d7ec06a1279a` |
| `TRILORA-Desktop-2.0.0.zip` | 6,812,423 | `8829ad6ac9e483f862677d3472eff72655d39bccdd083d3416667fc376b66a5f` |

`SHA256SUMS.txt` in `dist/windows/desktop-2.0.0/` holds the same hashes.

## Checks that passed

| Check | Command | Result |
| --- | --- | --- |
| Go vet (Windows build) | `GOOS=windows GOARCH=386 go vet ./...` in `desktop/legacy-go` | Passed, no findings |
| Go x86 build | `GOOS=windows GOARCH=386 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w"` | Passed; PE32 GUI Intel 80386; imports only `kernel32.dll` |
| Go x64 build | same with `GOARCH=amd64` | Passed; PE32+ GUI x86-64; imports only `kernel32.dll` |
| Installer vet/build | `go vet` + `go build` (from `desktop/build.sh`) | Passed; PE32 GUI; embedded SHA-256 values for all three builds |
| Rust target check | `cargo check --target x86_64-pc-windows-gnu` | Passed (warnings only) |
| Rust release build | `cargo build --release --target x86_64-pc-windows-gnu` with MinGW linker | Passed; PE32+ GUI x86-64, 547,840 bytes |
| Rust PE imports | `x86_64-w64-mingw32-objdump -p` | `ADVAPI32, GDI32, KERNEL32, SHELL32, USER32, WINHTTP, msvcrt, ntdll, bcryptprimitives, api-ms-win-core-synch-l1-2-0` |
| Go logic tests | `go test ./...` in `desktop/legacy-go` (with `TRILORA_LIVE=1`) | 6/6 passed: address normalization (10 cases), location parsing + tab history/back/forward, string table completeness + RO diacritics, bilingual text pick, local search, error localization |
| Live backend from Go API layer | `TestLiveBackend` (same run) | `app_state` returned 2 users, 1 post, 1 media, 3 groups; signed-out `trilora_add_post` rejected and mapped to error key `signin` |
| Rust logic tests | `cargo test --target x86_64-unknown-linux-gnu` | 5/5 passed: address normalization (7 cases), location parsing + tab history, bilingual pick + search, error localization, shared JSON string table completeness (233 keys, EN + RO present, RO diacritics kept) |
| Shared string table | `desktop/shared-api/ui-strings.json` exported from the Go table | 233 keys; Rust includes the same file at compile time |
| Packaging | `bash desktop/build.sh` | Produced all five files in `dist/windows/desktop-2.0.0/`, copied to `public/downloads/windows/` |

Warnings left in the Rust build are dead-code/unused-item warnings on non-Windows test
builds and a private-type visibility note; they do not affect the release binary.

## Checks that were NOT done (important)

| Check | Reason |
| --- | --- |
| Starting `TRILORA-Windows7-x86.exe` / `-x64.exe` on Windows 7 SP1, 8 or 8.1 | No Windows or Wine/VM available in this environment |
| Starting `TRILORA-Windows10-11-x64.exe` on Windows 10 or 11 | Same |
| Signing in / registering / posting / liking / following / messaging from the desktop UI | Requires running the GUI against the backend on Windows (or a headless Win32 runner, which was not available) |
| TLS handshakes from Windows 7 SP1 with the Go binary | Requires a real Windows 7 SP1 system with current root certificates |
| Installer run, version/architecture detection, download + SHA-256 verification, shortcut creation, uninstaller | Compiled only; not executed on Windows |
| Visual layout, classic chrome, themes, RO/EN switching, scrolling, tab switching, Enter-key handling, window resizing | Not viewed or clicked; logic tests cover routing/i18n only |
| Windows 10/11 32-bit and Windows 11 ARM64 | No builds produced |
| Code signing / SmartScreen behavior | No signing certificate |

The live backend check exercised the Go API layer (the same request/response code compiled
into the legacy app) on Linux. The Rust API layer (`api.rs`, WinHTTP) was compiled but its
network calls were **not executed**, because WinHTTP only exists on Windows.

## Manual test checklist for a Windows machine

Run this on each target OS to turn the design targets above into verified results:

1. **Windows 7 SP1 x86, Windows 7 SP1 x64, Windows 8.1 x64:** run the matching
   `TRILORA-Windows7-*.exe` from a local folder. Check that the window opens with the 2009
   chrome, status bar shows "Done" and Home lists the real posts. If the status shows a
   network error, confirm SP1 and Microsoft root certificate updates are installed.
2. **Windows 10 x64 and Windows 11 x64:** run `TRILORA-Windows10-11-x64.exe`. Confirm Home
   loads real posts.
3. **Navigation:** Back, Forward, Reload (F5), Home, address bar `#/video`, `home`, a full
   `https://ianrex933464.github.io/trilora-social/#/downloads` URL, and an external URL
   (opens the default browser). Open two tabs, switch, close one.
4. **Account:** create an account (or sign in with an existing one with username and with
   email), sign out, reload. Confirm the header shows the user and the status bar shows the
   signed-in user.
5. **Social actions:** publish a post, like/unlike it, open a media item, like it, add a
   comment, follow/unfollow a member from Members and from Profile, join/leave a community,
   send a message from Messages and from a profile, mark the conversation read, mark
   notifications read, use search with a toolbar word.
6. **Appearance:** click `RO`/`EN` in the status bar (menus, buttons and pages switch, with
   diacritics), click the theme label to cycle Light → Dark → System, use View → Theme and
   View → Language. Check scrolling with the wheel and PgUp/PgDn.
7. **Installer:** run `TRILORA-Setup.exe` (with the three EXEs next to it, and then without
   them to test download + SHA-256). Check shortcuts, `%LOCALAPPDATA%\TRILORA\TRILORA.exe`,
   Add/Remove Programs entry, and `Uninstall.exe /uninstall` (settings file should remain).
8. **Windows 10/11 32-bit:** confirm Setup explains that 32-bit is not supported.

Report the results per OS and build; until then, treat Windows compatibility as
**implemented and compiled, not verified on Windows**.
