# TRILORA — USB package for Samsung Smart TV 2013 (Orsay / F-series)

This folder is a ready-to-copy USB deployment package. The TV loads the app
from the USB stick. You do not need a laptop server, an IP address, IP Setting
or App Sync.

## What is on this drive

| Path | Purpose |
| --- | --- |
| `TRILORA/` | The TRILORA app (HTML, CSS, JS, images, `config.xml`). **Keep this folder at the USB root.** |
| `TRILORA_1.0.0.zip` | Backup copy of the packaged app. The TV does not install apps from a zip file. |
| `docs/USB_INSTALL.md` | Full install tutorial: format, copy, launch, remove. |
| `docs/USB_UPDATE.md` | How to update the app by USB. |
| `docs/COMPATIBILITY.md` | Supported models, firmware notes and known limits. |
| `docs/TROUBLESHOOTING.md` | Fixes for common problems. |
| `docs/TUTORIAL.md` | Picture tutorial: install and remote-control use. |
| `docs/PLAYBACK.md` | Video and music formats that 2013 TVs can play. |

## Quick start

1. Format a USB stick as **FAT32** (empty stick, 32 GB or smaller is best).
2. Copy the **contents** of this folder to the USB root, so the drive shows
   `TRILORA/`, `README.md`, `START_HERE.txt` and `docs/` at the top level.
3. Turn the TV on. Press **Smart Hub** → **Apps** (or **More Apps**).
4. Insert the USB stick into the TV USB port.
5. Wait a few seconds. **TRILORA** appears in the app list.
6. Select **TRILORA** and press **ENTER**.
7. Keep the USB stick inserted. On many models the app runs from the USB
   drive; removing the stick can close or hide the app.

## Important facts

- **No laptop IP is needed.** Do not enter any IP address in Smart Hub.
- **No laptop server is needed.** TRILORA is on this USB stick.
- **The backend is still live.** The app connects over HTTPS to the TRILORA
  server for videos, music, images and search. The USB stick only holds the
  app files. No passwords or secret keys are on the USB stick.
- **No firmware change.** This package does not root the TV, does not change
  firmware and does not install unknown scripts. Remove the folder to undo it.
- **USB loading is not an official Samsung feature.** It is a legacy Smart Hub
  behaviour observed on many 2013 F-series TVs (the SamyGO community used the
  same idea). It is **not guaranteed on every model and every firmware
  version**. Read [`COMPATIBILITY.md`](docs/COMPATIBILITY.md).
- **If the TV does not show TRILORA from USB**, do not use the old IP Setting
  method without asking first. See [`TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md).

## Check on the TV

Press **Menu** → **Support** → **Contact Samsung** to read your model code
(for example `UE40F6400`) and firmware. See
[`COMPATIBILITY.md`](docs/COMPATIBILITY.md) for the list of known F-series
firmware families.
