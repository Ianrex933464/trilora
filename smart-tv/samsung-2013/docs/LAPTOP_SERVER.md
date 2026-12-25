# Laptop sync server setup

The 2013 Samsung TV installs user apps with **App Sync**: the TV reads a small XML file
(`widgetlist.xml`) and downloads a zip from a web server on your own laptop. The IP you
enter in the TV menu is the laptop's LAN IP.

Do not use a public or third-party sync server. The TV app itself connects to the
TRILORA gateway over HTTPS; the laptop server only hands over the app files.

## Option A — Node sync server (recommended, zero dependencies)

Requirements: Node.js 18 or newer, `zip`/`unzip` (Git Bash or WSL on Windows).

```bash
cd smart-tv/samsung-2013
bash tools/build-widget.sh          # creates dist/TRILORA_1.0.0.zip
node tools/sync-server.mjs          # port 8080, LAN IP detected automatically
```

Options:

```bash
node tools/sync-server.mjs --port 8080 --ip 192.168.1.50
```

The server prints the laptop IP, the `widgetlist.xml` URL and the zip URL. It serves:

| URL | Content |
| --- | --- |
| `/widgetlist.xml` | Generated on each request with the laptop IP, port and current zip size. |
| `/widgets/TRILORA_1.0.0.zip` | The built widget package. |
| `/` | The widget source files (useful to preview the app in a desktop browser). |

Firewall: allow Node.js (or TCP port 8080) for **private networks**. On Windows:
Windows Security → Firewall & network protection → Allow an app through firewall →
Node.js → tick **Private**.

Check from another device on the same Wi-Fi (phone): open
`http://<laptop-ip>:8080/widgetlist.xml`. You must see XML, for example:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rsp stat="ok">
  <list>
    <widget id="TRILORA" version="1.0.0">
      <title>TRILORA</title>
      <compression type="zip" size="123456"/>
      <description>TRILORA video, muzica si imagini pentru Samsung Smart TV 2013</description>
      <download>http://192.168.1.50:8080/widgets/TRILORA_1.0.0.zip</download>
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
   - `<download>` must be `http://<laptop-ip>/widgets/TRILORA_1.0.0.zip` (add `:8080`
     only if your web server uses port 8080).
   - `<compression size="...">` must be the exact zip size in bytes
     (`wc -c < dist/TRILORA_1.0.0.zip`).
5. In the TV IP Setting, enter the laptop IP without a port. If your web server uses a
   non-standard port (for example 8080), you cannot enter it in IP Setting; use port 80
   or run the Node sync server.
6. Quick server with Python (port 8000, set the URL in `widgetlist.xml` to match):

```bash
cd dist
python3 -m http.server 8000
```

## Which IP address?

- The laptop's LAN IPv4 address: `192.168.x.x` or `10.x.x.x`.
- Not `127.0.0.1`, not `gsgtjmlaaegvapowklgz.supabase.co`, not the website URL.
- Windows: `ipconfig` → IPv4 Address of Wi-Fi / Ethernet.
- macOS: `ipconfig getifaddr en0` (Wi-Fi).
- Linux: `hostname -I` or `ip -4 addr`.
- The TV and the laptop must be on the same router/Wi-Fi network. Guest Wi-Fi networks
  often block device-to-device traffic.
