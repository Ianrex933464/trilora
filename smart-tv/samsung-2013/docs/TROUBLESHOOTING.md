# Troubleshooting

Two different network paths are involved. Keep them separate:

1. **Laptop sync server (HTTP, local):** `http://<laptop-ip>/widgetlist.xml` (port 80).
   Used only by Smart Hub → More Apps → Options → App Sync to download the app.
   The IP Setting menu must contain this laptop IP. The menu has no port field; the TV
   reads port 80 only.
2. **TRILORA backend (HTTPS, internet):** the gateway URL in `js/config.js`:
   `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv`.
   Used by the app after it starts. The laptop IP is not used here.

## App Sync problems (app does not appear on the TV)

| Symptom | Cause | Fix |
| --- | --- | --- |
| App Sync shows "No apps found" or an empty list | TV cannot reach `widgetlist.xml`, or the list is malformed | Open `http://<laptop-ip>/widgetlist.xml` on your phone. If the phone cannot open it, the problem is the laptop IP, the firewall or the Wi-Fi network. |
| Phone opens it, TV does not | TV and laptop are on different networks (guest Wi-Fi, VPN, 5 GHz vs. 2.4 GHz isolated SSID), or AP isolation is on | Put both on the same SSID without client isolation. Disable VPN on the laptop. |
| `widgetlist.xml` shows in the browser, but the TV stops during download | Zip URL wrong, zip missing, or the `<compression size>` value does not match the file size | Use `tools/sync-server.mjs`; it generates both values from the real zip. Or set `<download>` and `size` by hand (see `LAPTOP_SERVER.md`). |
| TV reports a network or server error | Windows firewall blocks Node.js, or the server does not listen on port 80 | Allow Node.js on private networks; check that the server window is still open and prints `Port: 80`. |
| Sync server stops with `EACCES` | Port 80 needs administrator rights | Windows: run Command Prompt or PowerShell as Administrator. macOS / Linux: use `sudo node tools/sync-server.mjs`. |
| Sync server stops with `EADDRINUSE` | Another program uses port 80 | Windows: stop IIS or World Wide Web Publishing Service. macOS: turn off Internet Sharing. Linux: stop Apache or nginx. |
| IP Setting refuses the address | Leading zeros or spaces | Enter only the four number groups (for example `192.168.1.50`), no port, no spaces. The TV uses port 80. |
| Dev login is rejected | Firmware expects the password | Try `develop` with password `sso1029dev!`; if the password field is not editable, enter only `develop`. Update the TV firmware and try again. |
| More Apps menu is different | Firmware version | Look for **Options**, **App Settings** or **Tools** in Apps / More Apps. The 2013 F-series guide is in `INSTALL_2013.md`. |
| App installs but exits at once | Zip root is wrong or `config.xml` is invalid | Rebuild with `tools/build-widget.sh`. `config.xml` and `index.html` must be directly in the zip root, not inside a folder. Use the generated `dist/TRILORA_1.0.0.zip` unchanged. |
| Old version keeps starting after update | Same `<ver>` in `config.xml` | Increase `<ver>`, rebuild, restart the server, run App Sync again. Delete the old app from More Apps if needed. |

## App runs, but the TRILORA server cannot be reached

The app shows **"Serverul TRILORA nu răspunde"** with the gateway URL and the error text.
Press ENTER to retry.

| Error shown | Meaning | Fix |
| --- | --- | --- |
| "Conexiunea HTTPS la serverul TRILORA a eșuat..." | Connection or TLS handshake failed | See "HTTPS / TLS" below. Check TV internet (Smart Hub apps such as YouTube/Weather work). |
| "Timpul de așteptare a expirat..." | No answer in 20 seconds | Check the Wi-Fi signal and try again. |
| "Serverul TRILORA a răspuns cu eroarea HTTP 401 / 404 / 500" | Gateway returns an error | Test the gateway from a PC: open `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv?action=ping`. It must return `{"ok":true,...}`. If the gateway was redeployed with JWT verification on, redeploy it with `--no-verify-jwt` (see README). |
| "Serverul TRILORA nu răspunde" right after launch | TV clock/date is wrong | In 2013 TVs TLS certificates can fail when the date is far in the past. Set the date/time in Menu → System → Time, or enable "Set automatically from network". |

### HTTPS / TLS on 2013 TVs

The 2013 Orsay browser must complete an HTTPS connection to Supabase. Supabase requires
TLS 1.2 or newer. Many F-series firmwares support this. If your TV firmware only does
TLS 1.0/1.1, the handshake fails and no app-side code can fix it.

What to try, in order:

1. Update the TV firmware (Menu → Support → Software Update → Online).
2. Set the correct date and time on the TV.
3. Test another HTTPS site in the TV browser (Smart Hub → Web Browser → open
   `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv?action=ping`).
   - If the browser shows JSON, HTTPS works and the problem is something else.
   - If the browser shows a certificate or connection error, TLS is the problem.
4. Alternative if the TV cannot use TLS 1.2:
   - Use the TV app for browsing only if your firmware supports modern TLS; otherwise the
     TRILORA service cannot be reached from this TV over HTTPS at all.
   - A local gateway on your own network is possible only with a certificate the TV
     trusts; 2013 TVs do not let you install certificates for arbitrary sites, so this is
     normally not practical. There is no working public-TLS-1.1 gateway from Supabase.
   - On the same TV, the TRILORA **website** (`https://ianrex933464.github.io/trilora-social/`)
     uses the same modern HTTPS and has the same limit.
5. If the TV fails HTTPS, tell me the exact error and the TV model; I can tell you
   whether your firmware supports TLS 1.2.

## App runs, but lists are empty

| Screen | Meaning |
| --- | --- |
| VIDEO empty | The TRILORA server has no rows with `type = video` yet. Upload a video on the TRILORA website and run App Sync/relaunch. |
| MUZICĂ empty | No rows with `type = music` yet. |
| A category is empty | The category keywords (for example Blues, Acustică) match `category`, title, description and tags. If no item matches, the app says so. Choose another category or "Toate ...". |
| IMAGINI empty or tile shows the TRILORA placeholder | The row has no usable `thumb` URL. Uploads from the website include a thumbnail. |

## Remote control and navigation

| Symptom | Fix |
| --- | --- |
| Focus is not visible | A green outline marks the focused tab, list item, thumbnail or row. Press UP to reach the tabs, LEFT to reach the side list. |
| RETURN does not go back | RETURN goes one level back: viewer/player → main area → left list → tabs → Smart Hub. EXIT closes the app at any time. |
| Search does not accept remote letters | Move to the search box (4th type button → DOWN → ENTER) and use the on-screen keyboard; OK runs the search. |
| Player keys do nothing | Press ENTER while the player is open to play/pause, LEFT/RIGHT to seek 10 seconds, STOP to close, RETURN to leave. |

## How to report a problem

Send: the TV model code (Menu → Support → Contact Samsung), the exact message on the TV,
and whether the phone can open `http://<laptop-ip>/widgetlist.xml`.
