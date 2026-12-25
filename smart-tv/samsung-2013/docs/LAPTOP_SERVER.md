# Laptop sync server setup

The 2013 Samsung TV installs user apps with **App Sync**: the TV reads a small XML file
(`widgetlist.xml`) and downloads a zip from a web server on your own laptop. The IP you
enter in the TV menu is the laptop's LAN IP.

The IP Setting menu on the TV takes an IP address only. It has no port field. The TV
reads `http://<laptop-ip>/widgetlist.xml` on port **80**. Keep the laptop server on
port 80.

Do not use a public or third-party sync server. The TV app itself connects to the
TRILORA gateway over HTTPS; the laptop server only hands over the app files.

## Option A — Node sync server (recommended, zero dependencies)

Requirements: Node.js 18 or newer, `zip`/`unzip` (Git Bash or WSL on Windows), and
administrator rights for port 80.

```bash
cd smart-tv/samsung-2013
bash tools/build-widget.sh          # creates dist/TRILORA_1.0.0.zip
node tools/sync-server.mjs          # port 80, LAN IP detected automatically
```

On macOS or Linux use `sudo node tools/sync-server.mjs`. On Windows run Command Prompt
or PowerShell as Administrator.

If the server stops with `EACCES`, port 80 needs administrator rights. If it stops with
`EADDRINUSE`, another program uses port 80 (IIS, Apache, nginx, Internet Sharing).

Options:

```bash
node tools/sync-server.mjs --ip 192.168.1.50
node tools/sync-server.mjs --port 8080   # desktop browser preview only, not for the TV
```

The server prints the laptop IP, the `widgetlist.xml` URL and the zip URL. It serves:

| URL | Content |
| --- | --- |
| `/widgetlist.xml` | Generated on each request with the laptop IP and current zip size. |
| `/widgets/TRILORA_1.0.0.zip` | The built widget package. |
| `/` | The widget source files (useful to preview the app in a desktop browser). |

Firewall: allow Node.js (or TCP port 80) for **private networks**. On Windows:
Windows Security → Firewall & network protection → Allow an app through firewall →
Node.js → tick **Private**.

Check from another device on the same Wi-Fi (phone): open
`http://<laptop-ip>/widgetlist.xml`. You must see XML, for example:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rsp stat="ok">
  <list>
    <widget id="TRILORA" version="1.0.0">
      <title>TRILORA</title>
      <compression type="zip" size="123456"/>
      <description>TRILORA video, muzica si imagini pentru Samsung Smart TV 2013</description>
      <download>http://192.168.1.50/widgets/TRILORA_1.0.0.zip</download>
    </widget>
  </list>
</rsp>
```

## Option B — any web server (Apache, nginx, Python)

The TV reads `http://<laptop-ip>/widgetlist.xml`. Put `widgetlist.xml` in the web root
and the zip in `widgets/`:

1. Build: `bash tools/build-widget.sh`.
2. Copy `dist/widgetlist.example.xml` to the web root as `widgetlist.xml`.
3. Copy `dist/TRILORA_1.0.0.zip` to the web root `widgets/` folder.
4. Edit `widgetlist.xml`:
   - `<download>` must be `http://<laptop-ip>/widgets/TRILORA_1.0.0.zip`.
   - `<compression size="...">` must be the exact zip size in bytes
     (`wc -c < dist/TRILORA_1.0.0.zip`).
5. In the TV IP Setting, enter the laptop IP without a port. The menu has no port field
   and the TV reads port 80 only. Use port 80 for your web server (IIS, Apache, nginx).

```bash
cd dist
python3 -m http.server 80
```

## Which IP address?

- The laptop's LAN IPv4 address: `192.168.x.x` or `10.x.x.x`.
- Not `127.0.0.1`, not `gsgtjmlaaegvapowklgz.supabase.co`, not the website URL.
- Windows: `ipconfig` → IPv4 Address of Wi-Fi / Ethernet.
- macOS: `ipconfig getifaddr en0` (Wi-Fi).
- Linux: `hostname -I` or `ip -4 addr`.
- The TV and the laptop must be on the same router/Wi-Fi network. Guest Wi-Fi networks
  often block device-to-device traffic.
