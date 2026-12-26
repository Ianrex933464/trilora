# Update TRILORA by USB

The USB drive is the update channel. No laptop server, IP address or App Sync
is used.

## Get the new version

1. Download the new TRILORA USB package or source for Samsung 2013
   (`smart-tv/samsung-2013` in the GitHub repository).
2. On a computer, check the new version number in `config.xml` (`<ver>`).
3. If you build the package yourself:

   ```bash
   cd smart-tv/samsung-2013
   bash tools/build-usb.sh
   # -> usb/  and  dist/TRILORA_USB.zip
   ```

   Use the version rules in the [README](../README.md#version-rules): small
   change +0.0.1, medium change +0.1, big big update +1. Raise `<ver>` in
   `config.xml`, `NAME` in `tools/build-widget.sh` and the zip name in
   `tools/build-usb.sh` before you build.

## Copy the update to the USB drive

1. Close TRILORA on the TV (**Exit**).
2. Remove the USB drive from the TV and connect it to the computer.
3. Delete the old `TRILORA/` folder on the USB drive.
4. Copy the new `TRILORA/` folder (with `config.xml`, `index.html`, `css/`,
   `js/`, `images/`, `widget.info`) to the USB root.
5. Optionally copy the new `docs/` files too.
6. Eject the drive safely.

Do not copy only some files. Always replace the whole `TRILORA/` folder.

## Apply the update on the TV

1. Turn the TV on and open **Smart Hub → Apps → More Apps**.
2. Insert the USB drive.
3. Wait 5–20 seconds. Open **TRILORA**.
4. Check the new behaviour or content.

## If the old version still starts

Some firmwares cache the app.

1. On the TV: **More Apps → select TRILORA → Tools/Options → Delete**.
2. Remove the USB drive.
3. Reinsert the USB drive.
4. Open **TRILORA** again.

If your firmware has no **Delete** option, use **Menu → Smart Hub → Smart Hub
Reset**, then insert the USB drive again. This resets only the Smart Hub
layout.

## Roll back to the previous version

Keep a copy of the previous `TRILORA/` folder. To roll back, replace the folder
on the USB drive with the old copy and follow the steps above. No firmware
change is needed for a rollback.

## Notes

- The app needs the TRILORA backend over HTTPS. An app update does not change
  the TV firmware or the TV network settings.
- The USB drive is not a database. Videos, music, images and search results
  always come from the live TRILORA server.
- Never put passwords or Supabase secret keys on the USB drive.
