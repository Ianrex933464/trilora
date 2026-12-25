# TRILORA on Samsung Smart TV 2013 — step-by-step tutorial

This tutorial shows how to put the TRILORA TV app on a **2013 Samsung Smart TV**
(F-series, Orsay) and how to use it with the TV remote.

Read it from start to finish once before you touch the TV. Each step is short.

---

## What you need

- A 2013 Samsung Smart TV (F-series, for example `UE40F6400`, `UE32F4500`).
- A laptop on the **same Wi-Fi or router** as the TV.
- Node.js 18 or newer on the laptop (for the small sync server).
- `zip` and `unzip` on the laptop. On Windows use Git Bash or WSL.
- The TV remote control.

Two different addresses are used. Do not mix them:

| Address | What it is | Where it goes |
| --- | --- | --- |
| `192.168.x.x` (your laptop IP) | The small sync server on your laptop. It only sends the app files to the TV. | The **IP Setting** menu on the TV. |
| `gsgtjmlaaegvapowklgz.supabase.co` | The TRILORA backend gateway. The app uses it to load videos, music and images. | Already inside the app (`js/config.js`). You do not type it anywhere. |

**The IP Setting menu never takes the Supabase address or the website address.**
It takes the IP of your own laptop.

---

## Part 1 — Check the TV model

1. Press **Menu** on the remote.
2. Open **Support** → **Contact Samsung**.
3. Find the model code, for example `UE40F6400`.

The 5th character is the year. This tutorial is for **F** models (2013).

| Model letter | Year | Works with this app? |
| --- | --- | --- |
| E | 2012 | No, menus are different. |
| **F** | **2013** | **Yes, use this tutorial.** |
| H | 2014 | No, menus are different. |
| J / K / M | 2015 and later | No, these are Tizen TVs. |

4. Also update the TV firmware: **Menu → Support → Software Update → Online**.
5. Check the TV date and time: **Menu → System → Time**. Set it to automatic.
   A wrong date can break the secure HTTPS connection to TRILORA.

---

## Part 2 — Prepare the laptop

1. Get the TV app folder from GitHub:
   ```bash
   git clone https://github.com/Ianrex933464/trilora-social.git
   cd trilora-social/smart-tv/samsung-2013
   ```
   If you already have the folder, skip this.
2. Build the app package:
   ```bash
   bash tools/build-widget.sh
   ```
   You will see: `Built dist/TRILORA_1.0.0.zip`.
3. Start the sync server. The TV IP Setting menu has **no port field**, so the TV
   always reads **port 80**. Start the server on port 80:
   - **Windows:** open Command Prompt or PowerShell **as Administrator**, then run:
     ```
     node tools/sync-server.mjs
     ```
   - **macOS / Linux:** run:
     ```
     sudo node tools/sync-server.mjs
     ```
   The server prints two important lines:
   ```
   Laptop IP address (enter this in the TV IP Setting menu): 192.168.1.50
   Port: 80
   ```
   **Write down this IP address.** It is your laptop IP. It is not `127.0.0.1`.
   If the server says port 80 needs administrator rights, close other web servers
   (IIS, Apache, nginx) or turn off Internet Sharing, then try again.
4. Allow Node.js through the laptop firewall for **private networks**:
   - Windows: Windows Security → Firewall & network protection → Allow an app
     through firewall → Node.js → tick **Private**.
   - macOS / Linux: allow incoming connections for Node.js on port 80.
5. Keep the server window open during the next steps. Do not close it.

### Quick test with your phone

Connect your phone to the same Wi-Fi. Open this address in the phone browser:

```
http://192.168.1.50/widgetlist.xml
```

Replace `192.168.1.50` with the IP printed by the server. You must see XML text
with a `<download>` line. If the phone cannot open it, the TV will not open it
either. Fix the Wi-Fi or the firewall first.

---

## Part 3 — Log in to the TV with the developer account

The 2013 TV needs the built-in developer login to allow App Sync.

1. Press **Smart Hub** on the remote.
2. Press **Menu** (or **Tools** inside Smart Hub) and open
   **Smart Features → Samsung Account → Log In**.
3. In the **E-mail / ID** field, type:
   ```
   develop
   ```
4. In the **Password** field, type:
   ```
   sso1029dev!
   ```
   On some firmware the password field is missing. Then type only `develop`
   and press **Log In**.
5. Press **Log In** and go back to Smart Hub.

This is a community-known 2013 developer login. It is not your personal
Samsung account.

---

## Part 4 — Set the laptop IP on the TV

1. Open **Smart Hub** → **Apps**.
2. Go down to **More Apps** at the bottom of the Apps screen. Press **Enter**.
3. Press **Options** (top-right) or the **Tools** button on the remote.
4. Choose **IP Setting**.
5. Type the **laptop IP** from Part 2, for example:
   ```
   192 . 168 . 1 . 50
   ```
   - Use IPv4 only (`192.168.x.x` or `10.x.x.x`).
   - The TV has no port field. Type only the IP address. The TV uses port 80.
   - Do not type the Supabase address or the website address.
6. Press **OK** / **Enter** to save.

The TV remembers this IP. You only change it when your laptop IP changes.

---

## Part 5 — Download the app to the TV (App Sync)

1. Make sure the sync server is still running on the laptop.
2. In **More Apps**, press **Options** again.
3. Choose **Start App Sync** (some firmware says **Start User App Sync**).
4. The TV shows a progress window while it downloads two files from your laptop:
   - `widgetlist.xml` — the app list.
   - `TRILORA_1.0.0.zip` — the app package.
5. Wait until **Complete** appears. Press **Enter**.
6. The **TRILORA** icon now appears in **More Apps**, usually at the end.

If the TV shows an empty list or an error, go to
[`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).

---

## Part 6 — Start TRILORA

1. Press **Smart Hub** → **More Apps**.
2. Select **TRILORA** and press **Enter**.
3. The app shows the loading screen first: **„Se încarcă videoclipurile,
   muzica și imaginile de pe serverul TRILORA...”**
4. Press **Enter** once if the remote does nothing. This gives focus to the app.

![TRILORA search screen on the TV](tutorial-search.jpg)

*Caută: search box, type buttons and pink CAUTĂ on the left; results on the right.*

If the app shows **„Serverul TRILORA nu răspunde”**, the TV cannot reach the
TRILORA gateway over HTTPS. That problem is separate from the laptop IP. See
[`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) → HTTPS / TLS.

---

## Part 7 — Use the app with the remote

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

In the **image viewer**: LEFT / RIGHT / UP / DOWN change the picture.
RETURN goes back to the gallery.

### Muzică (song list)

1. Select **Muzică** in the top tabs.
2. Choose a category in the left list (for example **Cele mai tari** or **Blues**).
   Press **RIGHT** to enter the song list.
3. Each row shows the song title on the left and the number of views on the
   right. Move with UP / DOWN.
4. Press **ENTER** to play the song.

### Caută (search)

1. Select **Caută** in the top tabs.
2. The left panel has a search box, the type buttons (**Video**, **Muzică**,
   **Imagini**, **Utilizatori**) and the pink **CAUTĂ** button.
3. Press **ENTER** on the search box. An on-screen keyboard opens. Type the word
   with the arrow keys. Choose **CAUTĂ** on the keyboard to accept it.
4. Choose a type with UP / DOWN and press **ENTER**.
5. Move to **CAUTĂ** and press **ENTER**. The results appear on the right as a
   thumbnail grid. The focused tile shows a black box with the title and views.
6. Press **RIGHT** to enter the results, move with the arrows, press **ENTER** to
   open one. **RETURN** goes back to the search panel.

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

## Part 8 — Update the app later

1. Change the source files.
2. Raise the version in `config.xml` (`<ver>1.0.1</ver>`) and in
   `tools/build-widget.sh` (`NAME`) and `tools/sync-server.mjs` (`ZIP_NAME`,
   `WIDGET_VERSION`).
3. Build again:
   ```bash
   bash tools/build-widget.sh
   ```
4. Stop the sync server with `Ctrl+C` and start it again (`node tools/sync-server.mjs`,
   with administrator rights).
5. On the TV: **More Apps → Options → Start App Sync**.
6. Open TRILORA again and check the change.

If the TV still starts the old version, select TRILORA in More Apps, choose
**Delete**, and run App Sync again.

---

## Common problems

| Problem | Fix |
| --- | --- |
| App Sync shows no app | Phone must open `http://<laptop-ip>/widgetlist.xml`. Check Wi-Fi, laptop firewall, and that the server is running on port 80. |
| Sync server stops with "EACCES" or "needs administrator rights" | Port 80 needs administrator rights. Windows: run the terminal as Administrator. macOS/Linux: use `sudo`. |
| Sync server stops with "EADDRINUSE" | Another program uses port 80. Stop IIS, Apache, nginx or Internet Sharing. |
| IP Setting rejects the IP | Type only four number groups, no spaces. The TV has no port field; it uses port 80. |
| Dev login is rejected | Try `develop` with password `sso1029dev!`; if there is no password field, type only `develop`. Update the firmware. |
| App opens but lists are empty | The TRILORA server has no videos, music or images of that type yet. Upload content on the TRILORA website. |
| App says „Serverul TRILORA nu răspunde” | TV internet or HTTPS problem. Check the TV date and time, update the firmware, and read [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). |
| Video does not play | The file is not H.264/AAC MP4. Read [`PLAYBACK.md`](PLAYBACK.md). |

More help:

- [`INSTALL_2013.md`](INSTALL_2013.md) — full install details.
- [`LAPTOP_SERVER.md`](LAPTOP_SERVER.md) — sync server options.
- [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) — all errors.
- [`PLAYBACK.md`](PLAYBACK.md) — supported formats.
