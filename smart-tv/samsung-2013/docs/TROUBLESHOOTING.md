# Troubleshooting

The app is installed from a USB drive. There is no laptop server and no IP
Setting. If you see an old guide that asks for a laptop IP or App Sync, ignore
it.

Two things can fail:

1. **USB app loading:** the TV does not show or start `TRILORA/` from the USB
   drive.
2. **TRILORA backend:** the app starts but cannot reach
   `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv`.

## USB problems (app does not appear or does not start)

| Symptom | Cause | Fix |
| --- | --- | --- |
| TRILORA does not appear in More Apps | USB inserted outside More Apps, folder not at root, or unsupported filesystem | Open **More Apps** first, then insert the drive. Check that `TRILORA/config.xml` is at the USB root. Format as **FAT32**. Wait 20 seconds; remove and reinsert. |
| TV says the USB device is not supported | exFAT, NTFS or a very large stick | Reformat the drive as **FAT32** with a label, use a 32 GB or smaller stick. On macOS use **MS-DOS (FAT)** and **Master Boot Record**. |
| Drive opens, but no app appears | Firmware scans a different folder name | Make sure `config.xml` and `index.html` are directly inside `TRILORA/`. Try renaming `TRILORA` to `userwidget`. Reinsert the drive. |
| App icon appears but exits at once | Incomplete copy or invalid `config.xml` | Copy the whole `TRILORA/` folder again from the USB package. Do not edit `config.xml`. |
| App disappears after the USB stick is removed | The app runs from the USB drive on your model | Keep the USB stick inserted while TRILORA is open. |
| App is gone after a TV restart | Smart Hub does not keep the USB app in the list | Insert the USB stick again and open **More Apps**. |
| Remote keys do nothing | App not focused | Press **Enter** once after launch. Check the remote batteries. |
| App is not compatible with my TV | TV is not a 2013 F-series Orsay model | Check the model code (`Menu → Support → Contact Samsung`). E/H models have different menus; J/K/M and newer are Tizen. |
| Old app version starts after an update | Firmware cached the old folder | Delete TRILORA from the app list (**Tools/Options → Delete**), remove and reinsert the USB drive. |
| USB method does not work on my firmware | Some firmwares do not load widgets from USB | Stop. Do not root or change firmware. Note the model and firmware and ask for the next safe option. |

## App runs, but the TRILORA server cannot be reached

The app shows **"Serverul TRILORA nu răspunde"** with the gateway URL and the
error text. Press ENTER to retry.

The app runs in **2013 compatibility mode** (`TV_COMPAT: true`): it asks the
gateway for `?action=compat&tv=2013` and loads the ASCII-only reply with a JSONP
`<script>` tag first, then with `XMLHttpRequest`. If the error text shows both
messages (one starts with `JSONP:` and one with `XHR:`), both ways failed. The
error screen also shows the app version and the mode.

| Error shown | Meaning | Fix |
| --- | --- | --- |
| "JSONP: Conexiunea la serverul TRILORA a eșuat..." and/or "XHR: Conexiunea HTTPS la serverul TRILORA a eșuat..." | Connection or TLS handshake failed, before the gateway runs | See "HTTPS / TLS" below. Check TV internet (Smart Hub weather or browser works). |
| "Timpul de așteptare a expirat..." | No answer in 20 seconds | Check the Wi-Fi signal and try again. |
| "Serverul TRILORA a răspuns cu eroarea HTTP 401 / 404 / 500" | Gateway returns an error | Test the gateway from a PC: open `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv?action=ping`. It must return `{"ok":true,...}`. |
| Error right after launch | TV clock/date is wrong | In 2013 TVs TLS certificates can fail with a wrong date. Set **Menu → System → Time** to automatic. |

### HTTPS / TLS on 2013 TVs

The 2013 Orsay browser must complete an HTTPS connection to Supabase. Supabase
requires TLS 1.2 or newer. Many F-series firmwares support this. If your
firmware supports only TLS 1.0/1.1, the handshake fails. No app code can add
TLS to the TV firmware.

What to try, in order:

1. Set the correct date and time on the TV.
2. Test in the TV browser (Smart Hub → Web Browser):
   `https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv?action=ping`
   - JSON text: HTTPS works. The problem is something else.
   - Certificate or connection error: TLS is the problem.
3. If the TV cannot use TLS 1.2 or SNI, TRILORA cannot reach the live server
   from this TV over HTTPS. The Supabase compatibility mode (`?compat=1`) fixes
   CORS, UTF-8 and JSONP inside the app, but it cannot add TLS to the firmware.
   Do not change the TV firmware or add unknown scripts. Ask for options.

## App runs, but lists are empty

| Screen | Meaning |
| --- | --- |
| VIDEO empty | The TRILORA server has no rows with `type = video` yet. Upload a video on the TRILORA website, then restart the app. |
| MUZICĂ empty | No rows with `type = music` yet. |
| A category is empty | The category keywords (for example Blues, Acustic) match `category`, title, description and tags. If no item matches, the app says so. Choose another category or "Toate ...". |
| IMAGINI empty or tile shows the TRILORA placeholder | The row has no usable `thumb` URL. Uploads from the website include a thumbnail. |

## Playback problems

| Symptom | Fix |
| --- | --- |
| Video does not play | The file must be MP4 (H.264 + AAC). See [`PLAYBACK.md`](PLAYBACK.md). |
| Music does not play | The file must be MP3, M4A (AAC) or WAV. |
| Picture is slow or missing | Use a JPEG thumbnail. Check the TV internet. |
| FF / RW does nothing | Seeking works only after the TV knows the file duration. Use MP4 files with `faststart`. |

## Remote control and navigation

| Symptom | Fix |
| --- | --- |
| Focus is not visible | A green outline marks the focused tab, list item, thumbnail or row. Press UP to reach the tabs, LEFT to reach the side list. |
| RETURN does not go back | RETURN goes one level back: viewer/player → main area → left list → tabs → Smart Hub. EXIT closes the app. |
| Search does not accept remote letters | Move to the search box and use the on-screen keyboard. The pink type buttons and CAUTĂ are on the left panel. |
| Player keys do nothing | Press ENTER while the player is open to play/pause, LEFT/RIGHT to seek 10 seconds, STOP to close, RETURN to leave. |

## How to report a problem

Send: the TV model code (`Menu → Support → Contact Samsung`), the software
version from the same screen, what you see on the TV, and where on the USB
steps it stopped.
