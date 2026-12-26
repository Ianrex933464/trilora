# Install TRILORA on a 2013 Samsung Smart TV by USB

This guide installs TRILORA from a **USB flash drive**. No laptop IP address,
no sync server, no IP Setting and no App Sync are used.

> **Read this first.** Samsung does not officially document installing a
> third-party Smart Hub widget from USB on 2013 F-series TVs. In practice, many
> F-series Orsay TVs load an unpacked widget from a FAT32 USB stick and show it
> in the app list. This is the same loading path that the SamyGO community
> used. It works on many models, but **not on every firmware version**. This
> package does **not** root the TV and does **not** change the firmware. See
> [`COMPATIBILITY.md`](COMPATIBILITY.md).

---

## 1. Check the TV model and firmware

1. Press **Menu** on the remote.
2. Open **Support** → **Contact Samsung**.
3. Write down the **model code** (for example `UE40F6400`) and the
   **software/firmware version** (for example `T-MST12DEUC-1113.0`).

The 5th character of the model code is the year:

| Code | Year | Platform | This package? |
| --- | --- | --- | --- |
| `...E...` | 2012 | Orsay | Install steps differ. Ask first. |
| `...F...` | **2013** | **Orsay** | **Yes. Use this guide.** |
| `...H...` | 2014 | Orsay | Different menu. Ask first. |
| `...J/K/M...` | 2015+ | Tizen | No. This is not a Tizen app. |

The TV needs internet access: the app loads videos, music and images from the
TRILORA server over HTTPS. The USB stick is only for the app files.

**Do not update or downgrade the firmware for this install.** Keep the
original firmware and Smart Hub.

---

## 2. Format the USB drive

Use a normal USB flash drive, **FAT32**, 32 GB or smaller is safest. A small
stick (2–8 GB) works well. Formatting erases the drive, so save your files
first.

### Windows

1. Insert the USB drive.
2. Open **File Explorer** → **This PC**.
3. Right-click the USB drive → **Format**.
4. File system: **FAT32**.
5. Allocation unit size: **Default allocation size**.
6. Volume label: `TRILORA`.
7. Tick **Quick Format** and press **Start**.

If Windows offers only `exFAT` or `NTFS` (drive larger than 32 GB), use a
smaller stick or a FAT32 format tool. The 2013 TV expects FAT32.

### macOS

1. Open **Disk Utility**.
2. Select the USB drive (the device, not only the volume).
3. Press **Erase**.
4. Format: **MS-DOS (FAT)**. Scheme: **Master Boot Record**.
5. Press **Erase**.

### Linux

```bash
# Find the device name first (for example /dev/sdb1). Be careful: this erases it.
sudo mkfs.vfat -F 32 -n TRILORA /dev/sdb1
```

---

## 3. Copy the TRILORA files to the USB drive

Copy the **contents** of the `usb/` folder (or extract `TRILORA_USB.zip`) to
the **root** of the USB drive. Do not copy the `usb` folder itself.

The drive must look like this:

```
(USB root)
├── TRILORA/
│   ├── config.xml
│   ├── index.html
│   ├── widget.info
│   ├── css/
│   ├── js/
│   └── images/
├── START_HERE.txt
├── README.md
├── TRILORA_1.1.0.zip        (backup only)
└── docs/
    ├── USB_INSTALL.md
    ├── USB_UPDATE.md
    ├── COMPATIBILITY.md
    ├── TROUBLESHOOTING.md
    ├── TUTORIAL.md
    └── PLAYBACK.md
```

Rules:

- `TRILORA/` must be at the **root** of the drive, not inside another folder.
- `config.xml` and `index.html` must be **directly inside** `TRILORA/`.
- Do not rename the files inside `TRILORA/`.
- The TV does **not** install the app from `TRILORA_1.1.0.zip`. The zip is
  only a backup. The extracted `TRILORA/` folder is what the TV reads.
- Safely eject the drive after copying.

---

## 4. Connect the USB drive and open TRILORA

1. Turn the TV on and wait for Smart Hub to start.
2. Press **Smart Hub** on the remote.
3. Open **Apps** (some firmwares say **Samsung Apps**), then go down to
   **More Apps**.
4. Insert the USB drive into a USB port on the TV.
5. If a **"New device detected"** message appears, dismiss it with **Enter**
   or **Return**. Keep the drive inserted.
6. Wait 5–20 seconds. **TRILORA** appears in the app list (often at the end,
   or on the **My Apps** / **Recently used** row).
7. Select **TRILORA** and press **Enter**.

The app starts and shows the TRILORA loading screen. Keep the USB drive in the
TV while TRILORA is open. On many 2013 models the app runs from the USB drive;
if you remove the stick, the app can close or disappear from the list.

### Optional: pin to the Smart Hub panel

In **More Apps**, select **TRILORA** and press **Tools** or **Options**. If the
menu shows **Pin**, choose it. Some firmwares do not offer this.

### Start the app next time

1. Insert the TRILORA USB drive.
2. **Smart Hub → More Apps → TRILORA → Enter**.

Some firmwares keep the app in the list for a while after the first load. If
TRILORA is gone after a reboot, insert the USB drive again.

---

## 5. Use the remote control

- **Arrows**: move the green focus border.
- **Enter**: open a tab, category, video, song or image; play/pause.
- **Return**: go back one level; at the top level it returns to Smart Hub.
- **Exit**: close TRILORA.
- **Play / Pause / Stop / FF / RW**: control the video or music player.

The full picture guide is in [`TUTORIAL.md`](TUTORIAL.md).

---

## 6. Update the app by USB

See [`USB_UPDATE.md`](USB_UPDATE.md). Short version:

1. Copy the new `TRILORA/` folder over the old one on the USB drive.
2. Remove the USB drive.
3. Insert it again.
4. Open **Smart Hub → More Apps → TRILORA**.

If the TV starts an old copy, delete TRILORA from the Smart Hub app list, then
insert the USB drive again.

---

## 7. Uninstall

1. Close TRILORA (**Exit**).
2. Remove the USB drive.
3. Delete the `TRILORA/` folder (and the other TRILORA files) from the USB drive.
4. On the TV: **Smart Hub → More Apps → TRILORA → Tools/Options → Delete**.
   If your firmware does not offer **Delete**, run **Smart Hub Reset** from
   **Menu → Smart Hub → Smart Hub Reset**. This resets the Smart Hub layout
   only, not the TV firmware.
5. Restart the TV with the USB drive removed.

The TV firmware and the Smart Hub stay untouched. Nothing else is changed.

---

## 8. Troubleshooting

| Problem | Fix |
| --- | --- |
| TRILORA does not appear after inserting the USB drive | Be in **More Apps** when you insert the drive. Wait 20 seconds. Remove the drive, reinsert it. Check that `TRILORA/config.xml` is directly on the USB root. |
| TV says the USB device is not supported | Reformat the drive as **FAT32**. Use a smaller stick. Use the **Master Boot Record** scheme on macOS. |
| TV shows the drive but no app | Try renaming the folder `TRILORA` to `userwidget` (keep `config.xml` inside it). Some firmwares scan that folder name. Reinsert the drive. |
| TRILORA appears, but exits at once | The files may be incomplete. Copy `TRILORA/` again from the USB package. Do not edit `config.xml`. |
| TRILORA starts but says the server does not respond | The TV cannot reach the TRILORA server over HTTPS. This is not a USB problem. Check TV internet, date and time. See [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). |
| Remote keys do nothing | Press **Enter** once to focus the app. Check the TV firmware is not a Tizen version. |
| App disappears after you remove the USB drive | The app runs from the USB drive on your model. Keep the drive inserted. |
| Still no app from USB | Stop here. Do not root the TV and do not change the firmware. Write down the model, firmware and what you see, and ask for the next safe option. |

Full list: [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).
