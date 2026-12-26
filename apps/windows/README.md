# TRILORA for Windows (1.0.x sources — superseded by `desktop/` 2.0.0)

> Version 2.0.0 of the desktop apps lives in [`desktop/`](../../desktop/README.md):
> `desktop/legacy-go/` (Windows 7/8/8.1, x86 + x64) and `desktop/modern-rust/`
> (Windows 10/11 x64), with the installer in `desktop/installers/` and the contract in
> `desktop/shared-api/`. The files in this folder are the previous 1.0.x sources and are
> kept for reference.

Native Windows desktop app for the official TRILORA Supabase server. It uses the same
accounts, profiles and posts as the website and mobile apps. The server is fixed to
`https://gsgtjmlaaegvapowklgz.supabase.co` and cannot be changed in the app.

## Two builds, selected by setup

| Windows version | App build | Language |
| --- | --- | --- |
| Windows 10 and Windows 11 (64-bit) | `trilora-win10.exe` | Rust |
| Windows 7, 8 and 8.1 (32-bit build, runs on 32 and 64-bit Windows) | `trilora-win7.exe` | Go 1.20 |

`trilora-setup.exe` is a small native setup launcher. It reads the real Windows version
with `RtlGetVersion`, detects the architecture, shows which build will be installed, then copies
the selected app to `%LOCALAPPDATA%\TRILORA\TRILORA.exe`, creates Desktop and Start Menu
shortcuts, and starts the app.

If the selected build is not next to setup, setup downloads it from the official GitHub release
(`v1.0.0`) and checks its SHA-256. The expected hashes of both builds are embedded at build time.

Keep all three files together in the bundle:

```text
trilora-setup.exe
trilora-win10.exe
trilora-win7.exe
```

The ready-to-copy bundle is `dist/windows/trilora-windows-1.0.0.zip`. The same files are published
on the GitHub release `v1.0.0` and listed on the website DOWNLOADS page.

## Features

- Native Win32 GUI (no Electron, no WebView, no browser runtime).
- Sign in with username or email, or create an account.
- Reads the live TRILORA feed from the `app_state` RPC.
- Publishes new posts through `trilora_add_post`.
- Shows the signed-in profile and role.
- Fixed official server URL and public publishable key only. No secret key is embedded.
- HTTPS through WinHTTP with TLS 1.2. The signed-in token is kept only in memory.

## Source layout

| Path | Purpose |
| --- | --- |
| `win10/` | Rust source (`src/main.rs`, `Cargo.toml`, `Cargo.lock`) for Windows 10/11. |
| `win7/` | Go 1.20 source (`main.go`, `go.mod`) for Windows 7/8/8.1. |
| `setup/` | Go 1.20 setup launcher (`main.go`, `go.mod`) with Windows version detection. |
| `build.sh` | Cross-builds all three executables from Linux. |

## Build from Linux

Needed tools:

- Rust stable with target `x86_64-pc-windows-gnu`
- MinGW-w64 for Linux cross-linking (`x86_64-w64-mingw32-gcc`)
- Go 1.20.14 (last Go release that supports Windows 7). Newer Go releases require
  Windows 10 and cannot build the Windows 7 app.

```bash
# Example paths used in this workspace
export PATH="$HOME/.cargo/bin:/tmp/toolchains/go/bin:$PATH"
export MINGW_BIN=/path/to/x86_64-w64-mingw32-cross/bin
export GO=/tmp/toolchains/go/bin/go
cd apps/windows
./build.sh
```

The script writes:

- `dist/windows/trilora-win10.exe` (Rust, x64, Windows 10/11)
- `dist/windows/trilora-win7.exe` (Go 1.20, x86, Windows 7/8/8.1)
- `dist/windows/trilora-setup.exe` (Go 1.20, x86 setup launcher)
- `dist/windows/trilora-windows-1.0.0.zip` (all three files together)

It also copies the files to `public/downloads/windows/`, `dist/web/downloads/windows/`
and `server/downloads/windows/` when those folders exist.

## Verification status

The three executables were compiled on Linux. `file` reports valid PE32/PE32+ Windows GUI
binaries, and the Rust build imports only Windows system DLLs (`KERNEL32`, `USER32`, `GDI32`,
`WINHTTP`, `msvcrt`, `ntdll` and one Windows synchronization API set). The Go binaries were
built with Go 1.20.14 and target Windows 7 subsystem version 6.1.

**Not tested on Windows:** this build machine is Linux and has no Windows, Wine or Windows
emulator. The Windows version detection, installer copy/shortcut steps, GitHub download of a
missing build, WinHTTP requests and GUI behavior were not run here. Test `trilora-setup.exe` on a
real Windows 10/11 or Windows 7/8.1 machine before distributing it.

Windows 7 must have TLS 1.2 enabled (for example through the Microsoft update that adds TLS 1.2
support to WinHTTP) because Supabase requires HTTPS with TLS 1.2.
