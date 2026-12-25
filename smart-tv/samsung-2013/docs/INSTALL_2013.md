# Install TRILORA on a 2013 Samsung Smart TV (F-series, Orsay)

This tutorial is written for a Samsung Smart TV made in **2013** (F-series, for example
`UE40F6400`, `UE32F4500`, `UN40F6300`). It uses the 2013 "user application" install
method: the TV downloads `widgetlist.xml` and the app zip from **your laptop** through
the **IP Setting** and **Start App Sync** menus in Smart Hub.

> The IP you enter in IP Setting is the local IP address of **your laptop** (the
> computer that serves the sync files). It is **not** the Supabase URL
> (`gsgtjmlaaegvapowklgz.supabase.co`) and **not** the TRILORA website URL. The app
> itself connects to the TRILORA backend over HTTPS after it starts.
>
> The IP Setting menu has **no port field**. The TV always reads port **80**.
> Start the sync server on port 80 (administrator rights are needed).

---

## Before you start: check the TV model

1. Press **Menu** on the remote.
2. Open **Support** → **Contact Samsung** (or **Product Information**).
3. Write down the model code, for example `UE40F6400` or `UN46F5500`.

The 5th character tells the year:

| Code | Year | Platform | This app? |
| --- | --- | --- | --- |
| `...E...` (2012) | 2012 | Orsay | Install steps differ (Tools → Settings → Development). |
| `...F...` (2013) | 2013 | Orsay | **Use this tutorial.** |
| `...H...` (2014) | 2014 | Orsay | Install steps differ (Apps → App Settings → 12345). |
| `...J/K/M...` | 2015+ | Tizen | No. This app is not for Tizen. |

This app is only for **2013 F-series** TVs. If you have a different year, the menus in
this guide will not match. Tell me your exact model code and I can adjust the guide.

Also check the TV firmware: **Menu → Support → Software Update → Online**. Install the
newest firmware first. Two more notes:

- The TV must have working internet access (the app reads content over HTTPS).
- The TV and the laptop must be on the **same local network** (same Wi-Fi or home router).

---

## Step 1. Get the app package and start the laptop server

On your laptop:

1. Get this folder (`smart-tv/samsung-2013` from the GitHub repository
   `Ianrex933464/trilora-social`):
   ```bash
   git clone https://github.com/Ianrex933464/trilora-social.git
   cd trilora-social/smart-tv/samsung-2013
   ```
   Or download the `dist/TRILORA_1.0.0.zip` package and skip to step 2.
2. Build the widget package (needs `zip` and `unzip`; on Windows use Git Bash or WSL):
   ```bash
   bash tools/build-widget.sh
   ```
   You get `dist/TRILORA_1.0.0.zip`.
3. Start the sync server on port 80 (the TV IP Setting has no port field):
   - Windows: open Command Prompt or PowerShell as Administrator:
     ```
     node tools/sync-server.mjs
     ```
   - macOS / Linux:
     ```
     sudo node tools/sync-server.mjs
     ```
   It prints something like:
   ```
   Laptop IP address (enter this in the TV IP Setting menu): 192.168.1.50
   Port: 80
   ```
   If port 80 is busy, stop IIS, Apache, nginx or Internet Sharing. On macOS or Linux
   use `sudo node tools/sync-server.mjs`. On Windows run the terminal as Administrator.
4. Allow **Node.js** / port **80** through the laptop firewall for private networks
   (Windows Defender Firewall: Allow an app → Node.js → Private networks).
5. Test on your phone (same Wi-Fi): open `http://192.168.1.50/widgetlist.xml` in the
   phone browser. You must see XML text with a `<download>` URL.

Details and alternatives (Apache, other web servers) are in
[`LAPTOP_SERVER.md`](LAPTOP_SERVER.md).

---

## Step 2. Access the Samsung developer account on the TV

For 2013 TVs the app sync is enabled by logging in with the special developer account
that the TV firmware ships with. This is **not** the personal Samsung account you use for
apps, and you do not need a developer.samsung.com account for App Sync.

1. Press the **Smart Hub** button on the remote.
2. Press **Menu** (on the standard remote) and open **Smart Features** →
   **Samsung Account** → **Log In**.
   (On some models: press **Tools** inside Smart Hub and choose **Login**.)
3. In the **E-mail / ID** field enter:
   ```
   develop
   ```
4. In the **Password** field enter:
   ```
   sso1029dev!
   ```
   On some firmware the password field is missing or refuses text. In that case enter
   only `develop` and press **Log In**.
5. Press **Log In** and exit the menu.

Notes:

- These credentials are the community-documented 2013 developer login (SamyGO wiki and
  the Emby/Jellyfin Orsay install guides). They are not a personal account and are not
  controlled by us.
- If your TV rejects `develop`, your firmware may need a different method. Write down
  the exact error and see [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).
- A developer account on `developer.samsung.com` plus a certificate profile is only
  needed for the old SDK 4.5 emulator and for publishing to Samsung's app store. The
  2013 "user app" install over App Sync does not use a certificate.

---

## Step 3. Locate the IP Setting menu

1. With the TV logged in as `develop`, press **Smart Hub**.
2. Go to the **Apps** area.
3. Move down to **More Apps** (at the bottom of the Apps screen) and press **Enter**.
4. On the More Apps screen press **Options** (top-right corner of the screen, or the
   **Tools** button on some firmwares).

The Options drop-down shows: **IP Setting**, **Start App Sync**, and (on some models)
Pinned apps.

---

## Step 4. Find your laptop's local IP address

The sync server already prints the correct address. To check it yourself:

- **Windows:** press `Win + R`, type `cmd`, press Enter, run `ipconfig`.
  Read **IPv4 Address** under your Wi-Fi or Ethernet adapter, for example
  `192.168.1.50`.
- **macOS:** System Settings → Network → Wi-Fi → Details → IP address.
- **Linux:** run `ip -4 addr` and read the address of your Wi-Fi/Ethernet interface.
- **Phone check:** the address that opens `http://<ip>/widgetlist.xml` in the
  phone browser is the right one.

Rules:

- Use the address of the **laptop** (the computer running `tools/sync-server.mjs`).
- Do **not** enter `gsgtjmlaaegvapowklgz.supabase.co`, `ianrex933464.github.io`,
  `127.0.0.1`, or a public IP address.
- Use IPv4 only (`192.168.x.x` or `10.x.x.x`). If the laptop has several adapters
  (VPN, VirtualBox, WSL), pass the right one:
  ```bash
  node tools/sync-server.mjs --ip 192.168.1.50
  ```

---

## Step 5. Enter the laptop IP address on the TV

1. In **More Apps → Options → IP Setting**, press **Enter**.
2. Enter the laptop IP from step 4 with the remote number keys (or the on-screen
   keypad): `192` `.` `168` `.` `1` `.` `50`.
   Use the arrow keys to move between the four number groups; on older firmware the dots
   are placed for you.
3. Press **OK** / **Enter** to save. The IP is stored by the TV until you change it.

The sync server must be running on the laptop while you do the next step.

---

## Step 6. Start application synchronization (App Sync)

1. Press **Options** again in More Apps.
2. Choose **Start App Sync** (some firmwares call it **Start User App Sync**).
3. The TV shows a progress window while it downloads:
   - `http://<laptop-ip>/widgetlist.xml`
   - `http://<laptop-ip>/widgets/TRILORA_1.0.0.zip`
4. Wait for **Complete** / **Synchronization completed** and press **Enter**.
5. The **TRILORA** icon appears in More Apps (usually at the end, marked as a user app).

If the list is empty or the TV reports a network error, check the laptop IP again and
see [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).

---

## Step 7. Install and launch TRILORA

- App Sync installs the app at the same time it downloads it. There is no extra
  "Install" button for a user app on 2013 TVs.
- On the TV: **Smart Hub** → **More Apps** (or the **Apps** list) → select **TRILORA** →
  press **Enter**.
- To add it to the main Smart Hub panel, select TRILORA in More Apps and use
  **Options → Pin** if your firmware offers it.
- Inside the app: use the arrows, **Enter**, **Return** and **Exit**. In the video and
  music player use **Play**, **Pause**, **Stop**, **Fast Forward** and **Rewind**.

---

## Step 8. Update the app

1. Change the source code.
2. Raise `<ver>` in `config.xml` (for example `1.0.1`).
3. Set the same version in `tools/build-widget.sh` (`NAME="TRILORA_1.0.1.zip"`) and
   `tools/sync-server.mjs` (`ZIP_NAME`, `WIDGET_VERSION`).
4. Run `bash tools/build-widget.sh`.
5. Stop the sync server (Ctrl+C) and start it again with administrator rights:
   `node tools/sync-server.mjs` (Windows, as Administrator) or
   `sudo node tools/sync-server.mjs` (macOS / Linux).
6. On the TV: **More Apps → Options → Start App Sync** again. The TV downloads the new
   zip and replaces the old app.
7. Open TRILORA and check the change.

If the TV keeps the old version, remove TRILORA (select it → Tools/Options → Delete)
and run App Sync again.

---

## Step 9. Troubleshooting quick list

| Problem | First check |
| --- | --- |
| TV says it cannot connect during App Sync | TV and laptop on the same Wi-Fi? Server running on port 80? Firewall allows Node.js? Test `http://<ip>/widgetlist.xml` from your phone. |
| Sync server stops with EACCES or EADDRINUSE | Port 80 needs administrator rights (run terminal as Administrator, or use `sudo`). Stop IIS, Apache, nginx or Internet Sharing if port 80 is busy. |
| TV finds no app | `widgetlist.xml` `<download>` URL must use the laptop IP and port; the `<size>` must match the zip size (the sync server fills both automatically). |
| App opens but shows "Serverul TRILORA nu răspunde" | The TV has no HTTPS internet access or cannot complete TLS with the gateway. This is separate from the laptop IP. See [`PLAYBACK.md`](PLAYBACK.md) and [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). |
| App starts and exits immediately | `config.xml` invalid or zip has an extra top folder. Rebuild with `tools/build-widget.sh`; `config.xml` and `index.html` must be at the zip root. |
| Remote buttons do nothing | Focus the app by pressing Enter once after launch; check TV firmware is up to date. |

Full list: [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).
