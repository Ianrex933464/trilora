# TRILORA on Samsung Smart TV 2013 — step-by-step USB tutorial

This tutorial shows how to put the TRILORA TV app on a **2013 Samsung Smart TV**
(F-series, Orsay) with a **USB flash drive**, and how to use it with the TV
remote.

No laptop IP address, no sync server and no IP Setting are needed.

---

## What you need

- A 2013 Samsung Smart TV (F-series, for example `UE40F6400`, `UE32F4500`).
- A USB flash drive, FAT32, 32 GB or smaller (2–8 GB is best).
- A computer to copy the files to the USB drive.
- A working internet connection on the TV (the app loads content from the
  TRILORA server).
- The TV remote control.

---

## Part 1 — Check the TV model

1. Press **Menu** on the remote.
2. Open **Support** → **Contact Samsung**.
3. Find the model code, for example `UE40F6400`, and the software version.

The 5th character is the year. This tutorial is for **F** models (2013).

| Model letter | Year | Works with this app? |
| --- | --- | --- |
| E | 2012 | No, menus are different. |
| **F** | **2013** | **Yes, use this tutorial.** |
| H | 2014 | No, menus are different. |
| J / K / M | 2015 and later | No, these are Tizen TVs. |

4. Check the TV date and time: **Menu → System → Time**. Set it to automatic.
   A wrong date can break the secure HTTPS connection to TRILORA.
5. Do not update or downgrade the firmware for this app. Keep the original
   firmware and Smart Hub.

---

## Part 2 — Prepare the USB drive

1. Insert the USB drive into the computer.
2. Format it as **FAT32**:
   - **Windows:** File Explorer → This PC → right-click the drive → Format →
     File system **FAT32** → Quick Format → Start.
   - **macOS:** Disk Utility → select the drive → Erase → **MS-DOS (FAT)**,
     Scheme **Master Boot Record**.
   - **Linux:** `sudo mkfs.vfat -F 32 -n TRILORA /dev/sdX1`.
3. Get the TRILORA USB package:
   - Download `TRILORA_USB.zip` from the TRILORA smart-tv downloads, or
     build it from the source (`bash tools/build-usb.sh`).
4. Extract the zip or copy the **contents** of the `usb/` folder to the **root**
   of the USB drive. The drive must show:
   ```
   TRILORA/            <- app folder (config.xml inside)
   README.md
   START_HERE.txt
   docs/
   TRILORA_1.0.0.zip   <- backup only
   ```
5. `TRILORA/` must be at the root, not in another folder. `config.xml` and
   `index.html` must be directly inside `TRILORA/`.
6. Eject the USB drive safely.

The TV does not install from `TRILORA_1.0.0.zip`. The extracted folder is the
app.

---

## Part 3 — Connect the USB drive and open TRILORA

1. Turn the TV on. Press **Smart Hub**.
2. Open **Apps** (some firmware says **Samsung Apps**), then go down to
   **More Apps**.
3. Insert the USB drive into the TV USB port.
4. If **"New device detected"** appears, dismiss it. Keep the drive inserted.
5. Wait 5–20 seconds. **TRILORA** appears in the app list.
6. Select **TRILORA** and press **Enter**.

If TRILORA does not appear, see
[`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). Keep the USB drive in the TV while
you use the app.

**Important:** USB loading of a Smart Hub widget is not an official Samsung
feature. It works on many 2013 F-series TVs, but not on every firmware
version. See [`COMPATIBILITY.md`](COMPATIBILITY.md).

---

## Part 4 — Start TRILORA and use the remote

The app shows the loading screen first: **„Se încarcă videoclipurile, muzica și
imaginile de pe serverul TRILORA...”** Then the VIDEO tab opens. Press **Enter**
once if the remote does nothing; this gives focus to the app.

![TRILORA search screen on the TV](tutorial-search.jpg)

*Caută: search box, type buttons and pink CAUTĂ on the left; results on the right.*

A bright **green border** always shows where you are. Top tabs: **Video**,
**Muzică**, **Imagini**, **Caută**. A second list runs down the left side.

![TRILORA music screen on the TV](tutorial-music.jpg)

*Muzică: categories on the left, songs on the right, views on the right of each row.*

### Video and Imagini (thumbnail grid)

| Remote key | Action |
| --- | --- |
| LEFT / RIGHT / UP / DOWN | Move the green border between thumbnails. |
| ENTER | Open the video in the player, or open the image in the viewer. |
| LEFT from the first column | Go back to the left list. |
| UP from the first row | Go back to the top tabs. |
| RETURN | Go back one level. |

In the **image viewer**: arrows change the picture. RETURN goes back to the
gallery.

### Muzică (song list)

1. Select **Muzică** in the top tabs.
2. Choose a category in the left list (for example **Cele mai tari** or
   **Blues**). Press **RIGHT** to enter the song list.
3. Move with UP / DOWN. Each row shows the title, views and duration.
4. Press **ENTER** to play the song.

### Caută (search)

1. Select **Caută** in the top tabs.
2. The left panel has the search box, type buttons (**Video**, **Muzică**,
   **Imagini**, **Utilizatori**) and the pink **CAUTĂ** button.
3. Press **ENTER** on the search box. Use the on-screen keyboard with the
   arrows. Choose **CAUTĂ** on the keyboard to accept the word.
4. Choose a type with UP / DOWN and press **ENTER**.
5. Move to **CAUTĂ** and press **ENTER**. Results appear on the right as a
   thumbnail grid. The focused tile shows a black box with title and views.
6. Press **RIGHT** to enter the results, move with the arrows, and press
   **ENTER** to open one. **RETURN** goes back to the search panel.

### Player keys (videos and music)

| Remote key | Action |
| --- | --- |
| ENTER or PLAY | Play / pause. After an error: try again. |
| PAUSE | Pause. |
| FAST FORWARD or RIGHT | Jump forward 10 seconds. |
| REWIND or LEFT | Jump back 10 seconds. |
| STOP | Stop the file and close the player. |
| RETURN | Close the player and go back. |
| EXIT | Close the whole app at any time. |

---

## Part 5 — Update the app later

1. On the computer, copy the new `TRILORA/` folder to the USB drive, replacing
   the old `TRILORA/` folder.
2. Eject the USB drive, then insert it into the TV again.
3. Open **Smart Hub → More Apps → TRILORA**.

If the old version starts, delete TRILORA from the app list and insert the USB
drive again. Full steps: [`USB_UPDATE.md`](USB_UPDATE.md).

---

## Common problems

| Problem | Fix |
| --- | --- |
| TRILORA does not appear | Insert the USB drive while you are in **More Apps**. Check `TRILORA/config.xml` is at the USB root. Format the drive as **FAT32**. Wait 20 seconds, then reinsert. |
| TV says USB not supported | Reformat as **FAT32**. Use a smaller drive. macOS: Master Boot Record. |
| App shows the drive but no app | Try renaming the folder `TRILORA` to `userwidget`. Reinsert. |
| App opens but lists are empty | The TRILORA server has no videos, music or images of that type yet. |
| App says „Serverul TRILORA nu răspunde” | TV internet or HTTPS problem. Check the TV date/time and read [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). This is not a USB problem. |
| Video does not play | The file is not H.264/AAC MP4. Read [`PLAYBACK.md`](PLAYBACK.md). |
| App closes or disappears after USB removal | Keep the USB drive inserted. |

More help:

- [`USB_INSTALL.md`](USB_INSTALL.md) — full USB install and uninstall steps.
- [`USB_UPDATE.md`](USB_UPDATE.md) — USB updates and rollback.
- [`COMPATIBILITY.md`](COMPATIBILITY.md) — models, firmware and limits.
- [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) — all errors.
- [`PLAYBACK.md`](PLAYBACK.md) — supported formats.
