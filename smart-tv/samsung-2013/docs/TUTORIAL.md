# TRILORA on Samsung Smart TV 2013 — USB tutorial

This tutorial shows how to make a **TRILORA USB drive** on a computer, then
install and open TRILORA on a **2013 Samsung Smart TV** (F-series, Orsay).

You do **not** need a laptop IP address, a sync server, IP Setting or App Sync.
The USB drive holds the app. The TV still uses the internet for videos, music
and images.

**Follow the parts in order.** Each step is short.

---

## What you need

- A 2013 Samsung Smart TV (F-series, for example `UE40F6400`, `UE32F4500`).
- A USB flash drive: **FAT32**, 32 GB or smaller (2–8 GB is best).
- A computer with a USB port (Windows, macOS or Linux).
- The file `TRILORA_USB.zip`. Download it here:
  https://gsgtjmlaaegvapowklgz.supabase.co/storage/v1/object/public/trilora-downloads/smart-tv/TRILORA_USB.zip
- A working internet connection on the TV.
- The TV remote control.

---

## Part 1 — Check the TV model

1. Press **Menu** on the remote.
2. Open **Support** → **Contact Samsung**.
3. Write down the **model code** (for example `UE40F6400`) and the **software
   version** (for example `T-MST12DEUC-1113.0`).

The 5th character of the model code is the year. This tutorial is for **F**
models (2013).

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

## Part 2 — Make the USB drive

This is the most important part. The TV reads an **unpacked folder** called
`TRILORA` from the **root** of the USB drive. The TV does **not** install the
app from the `.zip` file.

### Step 2.1 — Format the USB drive as FAT32

Formatting erases the drive. Save your files from the drive first.

**Windows**

1. Insert the USB drive.
2. Open **File Explorer** → **This PC**.
3. Right-click the USB drive → **Format**.
4. Set **File system** to **FAT32**.
5. Set **Allocation unit size** to **Default allocation size**.
6. Set **Volume label** to `TRILORA`.
7. Tick **Quick Format** and press **Start**.

If Windows shows only `exFAT` or `NTFS`, the drive is larger than 32 GB. Use a
smaller USB drive, or a FAT32 format tool.

**macOS**

1. Open **Disk Utility**.
2. Select the USB drive (the device, not only the volume).
3. Press **Erase**.
4. Set **Format** to **MS-DOS (FAT)** and **Scheme** to **Master Boot Record**.
5. Press **Erase**.

**Linux**

```bash
# Find the device name first (for example /dev/sdb1). This erases the drive.
sudo mkfs.vfat -F 32 -n TRILORA /dev/sdb1
```

### Step 2.2 — Put the TRILORA files on the USB drive

1. Download `TRILORA_USB.zip` from the link at the top of this page. Save it
   on the computer, not on the USB drive.
2. Extract the zip **directly to the root of the USB drive**:
   - **Windows:** right-click `TRILORA_USB.zip` → **Extract All...** → choose
     the USB drive (for example `E:\`) as the destination → **Extract**.
   - **macOS:** double-click the zip. Copy the extracted files to the USB
     drive root.
   - **Linux:** run
     `unzip TRILORA_USB.zip -d /media/<your-name>/TRILORA`
     (replace the path with the USB mount point).
3. Open the USB drive. It must look **exactly** like this:

```
(USB drive root)
├── TRILORA/              <- the app folder
│   ├── config.xml
│   ├── index.html
│   ├── widget.info
│   ├── css/
│   ├── js/
│   └── images/
├── START_HERE.txt
├── README.md
├── TRILORA_1.0.0.zip     <- backup only
└── docs/
    ├── TUTORIAL.md
    ├── USB_INSTALL.md
    ├── USB_UPDATE.md
    ├── COMPATIBILITY.md
    ├── TROUBLESHOOTING.md
    └── PLAYBACK.md
```

Check these points:

- `TRILORA` is at the **top level** of the USB drive. It is **not** inside a
  folder called `TRILORA_USB` or `usb`.
- `config.xml` and `index.html` are **directly inside** `TRILORA`. They are
  **not** inside another subfolder.
- Do not rename the files inside `TRILORA`.
- `TRILORA_1.0.0.zip` is only a backup. The TV does not use it. Leave it on
  the drive or delete it; the app still works.
- If extraction made a folder like `TRILORA_USB/TRILORA/…`, move `TRILORA`
  and the other files up to the USB root.

4. Eject the USB drive safely.

**Quick check:** unplug the USB drive and look at it on the computer again. You
must see the `TRILORA` folder as soon as you open the drive.

---

## Part 3 — Install TRILORA on the TV from the USB drive

1. Turn the TV on. Press **Smart Hub** on the remote.
2. Open **Apps** (some firmware says **Samsung Apps**).
3. Go down to **More Apps** and press **Enter**.
4. Insert the USB drive into a USB port on the TV.
5. If **"New device detected"** appears, dismiss it with **Enter** or
   **Return**. Keep the USB drive inserted.
6. Wait 5–20 seconds. The **TRILORA** icon appears in the app list (often at
   the end, or in **My Apps** / **Recently used**).
7. Select **TRILORA** and press **Enter**.

The app opens. **Keep the USB drive inserted.** On many 2013 models the app
runs from the USB drive. If you remove the drive, the app can close or
disappear from the list.

Next time, do the same: insert the USB drive, open **Smart Hub → More Apps**,
select **TRILORA**, press **Enter**.

**Important:** USB loading of a Smart Hub widget is not an official Samsung
feature. It works on many 2013 F-series TVs, but not on every firmware
version. Read [`COMPATIBILITY.md`](COMPATIBILITY.md).

---

## Part 4 — Use TRILORA with the remote

The app shows the loading screen first: **„Se încarcă videoclipurile, muzica și
imaginile de pe serverul TRILORA...”** Then the VIDEO tab opens. Press **Enter**
once if the remote does nothing. This gives focus to the app.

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

## Part 5 — Update TRILORA by USB

1. Close TRILORA on the TV (**Exit**).
2. Remove the USB drive and connect it to the computer.
3. Delete the old `TRILORA` folder on the USB drive.
4. Copy the new `TRILORA` folder from the new package to the USB root.
   Replace the whole folder. Do not copy only some files.
5. Eject the USB drive safely, then insert it into the TV again.
6. Open **Smart Hub → More Apps → TRILORA**.

If the old version starts, delete TRILORA from the app list
(**Tools/Options → Delete**), remove the USB drive, and insert it again. Full
steps: [`USB_UPDATE.md`](USB_UPDATE.md).

---

## Part 6 — Remove TRILORA

1. Close TRILORA (**Exit**).
2. Remove the USB drive.
3. Delete the `TRILORA` folder from the USB drive. The app is now uninstalled.
4. On the TV: **More Apps → select TRILORA → Tools/Options → Delete** (if your
   firmware shows this option).

The TV firmware and Smart Hub are not changed.

---

## Common problems

| Problem | Fix |
| --- | --- |
| TRILORA does not appear | Insert the USB drive while you are in **More Apps**. Check that `TRILORA/config.xml` is directly on the USB root. Format the drive as **FAT32**. Wait 20 seconds, then reinsert. |
| TV says the USB device is not supported | Reformat as **FAT32**. Use a smaller drive (32 GB or less). On macOS use **MS-DOS (FAT)** and **Master Boot Record**. |
| The USB drive has a folder inside a folder | Move `TRILORA` and the other files to the USB root. `TRILORA` must be at the top level. |
| TV shows the drive but no app | Try renaming the folder `TRILORA` to `userwidget` (keep `config.xml` inside it). Reinsert the drive. |
| TRILORA appears but exits at once | Copy the whole `TRILORA` folder again from the zip. Do not edit `config.xml`. |
| App opens but lists are empty | The TRILORA server has no videos, music or images of that type yet. |
| App says „Serverul TRILORA nu răspunde” | TV internet or HTTPS problem. Check the TV date and time and read [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). This is not a USB problem. |
| Video does not play | The file is not H.264/AAC MP4. Read [`PLAYBACK.md`](PLAYBACK.md). |
| App closes or disappears after USB removal | Keep the USB drive inserted. |
| Still no app from USB | Do not root the TV and do not change the firmware. Write down the model, firmware and what you see, and ask for the next safe option. |

More help:

- [`USB_INSTALL.md`](USB_INSTALL.md) — full USB install and uninstall steps.
- [`USB_UPDATE.md`](USB_UPDATE.md) — USB updates and rollback.
- [`COMPATIBILITY.md`](COMPATIBILITY.md) — models, firmware and limits.
- [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) — all errors.
- [`PLAYBACK.md`](PLAYBACK.md) — supported formats.
