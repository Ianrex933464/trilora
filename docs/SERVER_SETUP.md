# TRILORA server setup

> **Supabase update (2026-12-23):** TRILORA now uses the existing Supabase project `gsgtjmlaaegvapowklgz` as its backend. This document is retained for the legacy Node/SQLite API and older build notes; see [README](../README.md), [SUPABASE.md](SUPABASE.md) and [API.md](API.md) for current setup. Demo login and the old `api.trilora.example` placeholder are no longer used.

TRILORA has its own backend. It is a single Node.js 24 ESM file (`server/index.mjs`) with no npm
dependencies: SQLite (`node:sqlite`), scrypt password hashing, disk uploads, Bearer sessions, admin
tools and release metadata. It never calls the original Trilulilu servers.

## 1. Run locally

```bash
# Node 24+ is required for node:sqlite
node --version

# API only (default http://0.0.0.0:8787)
node server/index.mjs

# Website dev server (Vite proxies /api, /downloads and /uploads to 127.0.0.1:8787)
npm ci
npm run dev
```

Open the website at `http://localhost:3000`. The mobile apps should use
`http://10.0.2.2:8787/api/v1` in an Android emulator or your machine's LAN IP
`http://192.168.x.x:8787/api/v1` on a real device for local tests (HTTP is allowed by the Android
build for development; use HTTPS in production).

On first start the server creates `server/data/trilora.db` and seeds `server/seed.json` with members,
media, posts, comments, messages, groups and notifications. The demo account is `andrei` /
`trilora2009` and is an administrator (`TRILORA_ADMIN_USERNAME`). All seeded accounts use the same demo
password. Change it or disable demo login in production.

To reset a local test database, stop the server and remove `server/data/` (this deletes local
uploads and accounts). Then start the server again.

## 2. Configuration (environment variables)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` or `TRILORA_PORT` | `8787` | HTTP listen port. |
| `HOST` | `0.0.0.0` | Listen address. Use `127.0.0.1` behind a reverse proxy. |
| `TRILORA_PUBLIC_URL` | request host | Public base URL used to build download links, e.g. `https://api.trilora.example`. Set it in production. |
| `TRILORA_CORS_ORIGINS` | `*` | Comma-separated allowed browser origins. Set your website origin in production. |
| `TRILORA_DATA_DIR` | `server/data` | SQLite database + `uploads` folder. Back it up. |
| `TRILORA_DEMO_LOGIN` | `1` | `0` disables `POST /auth/demo`. |
| `TRILORA_DEMO_PASSWORD` | `trilora2009` | Demo password for seed accounts. |
| `TRILORA_ADMIN_USERNAME` | `andrei` | Account that receives the admin role. |
| `TRILORA_EXPOSE_TOKENS` | `1` | `1` returns verification/reset tokens in API responses (for use without email). Set `0` behind real email delivery. |
| `TRILORA_SESSION_DAYS` | `30` | Session lifetime in days. |
| `TRILORA_SERVE_WEB` | `0` | `1` also serves the built website from `dist/web/` (same origin as the API). |

Copy `server/.env.example` to `server/.env` as a reference. The server does not load `.env` itself;
export the variables in your process manager (systemd `EnvironmentFile=`, Docker env, etc.).

## 3. Production deployment (HTTPS)

Put the API behind a TLS-terminating reverse proxy. Example with Caddy:

```
api.trilora.example {
    reverse_proxy 127.0.0.1:8787
    encode gzip
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options nosniff
        Referrer-Policy no-referrer
    }
}
```

Example nginx location:

```
server {
    listen 443 ssl http2;
    server_name api.trilora.example;
    ssl_certificate     /etc/letsencrypt/live/api.trilora.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.trilora.example/privkey.pem;
    client_max_body_size 12m;
    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

`client_max_body_size` must be above the 6 MB file limit because uploads are sent as base64 JSON.

Example systemd unit:

```ini
[Unit]
Description=TRILORA API
After=network.target

[Service]
WorkingDirectory=/srv/trilora
ExecStart=/usr/bin/node server/index.mjs
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=TRILORA_PORT=8787
Environment=TRILORA_PUBLIC_URL=https://api.trilora.example
Environment=TRILORA_DATA_DIR=/var/lib/trilora
Environment=TRILORA_CORS_ORIGINS=https://trilora.example
Environment=TRILORA_DEMO_LOGIN=0
Environment=TRILORA_EXPOSE_TOKENS=0
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## 4. Website build and hosting

```bash
# Point the website at the production API (default is same-origin /api/v1)
VITE_API_BASE=https://api.trilora.example/api/v1 npm run build
```

The output goes to `dist/web/` (kept apart from `dist/android/`, so a website build never deletes the
APK). Serve `dist/web/` with any static host, or set `TRILORA_SERVE_WEB=1` and let the API server serve
`dist/web/` too. `src/api.ts` reads `VITE_API_BASE`; the dev server uses the proxy in
`vite.config.ts` (`TRILORA_API_TARGET` overrides the target).

Copy `public/downloads/trilora-android-1.0.0.apk` to `server/downloads/` (the Android `build.sh`
already does this) and keep `server/releases.json` aligned with the real file size, SHA-256 and date.
The server only marks a release `available` when the file exists in `server/downloads/`.

## 5. Production checklist

- [ ] Replace `api.trilora.example` with your real domain in reverse proxy, `TRILORA_PUBLIC_URL` and
      the website build (`VITE_API_BASE`). The mobile apps can use their runtime Server settings, but
      rebuild the Android APK with a new default URL in `res/values/strings.xml` if you want the
      placeholder removed from the distributed binary.
- [ ] Serve only HTTPS. Android 4.0 supports TLS 1.0; configure the proxy to allow modern TLS
      (1.2+) and keep old protocols disabled unless you specifically support very old devices.
      The Android client enables TLS 1.2 when the device supports it. The iOS Info.plist allows
      arbitrary loads so local HTTP test servers work on newer iOS; production must use HTTPS.
- [ ] Change the demo password or set `TRILORA_DEMO_LOGIN=0`; change the seeded accounts' passwords
      before real use.
- [ ] Set `TRILORA_CORS_ORIGINS` to your website origin.
- [ ] Set `TRILORA_EXPOSE_TOKENS=0` and connect email delivery before real password recovery.
- [ ] Back up `TRILORA_DATA_DIR` (SQLite database + uploads). Keep it outside the git checkout.
- [ ] Keep mobile signing keys and provisioning profiles private; never commit `*.keystore`,
      `*.jks`, `*.p12` or `*.mobileprovision`.
- [ ] Review the community rules and moderation workflow in `src/pages/InfoPages.tsx` and
      `apps/*` help text so they match your deployment.
- [ ] The server has no rate limiter beyond JSON size limits; add a proxy-level rate limit/WAF if
      the deployment is public.

## 6. Data model and storage

- SQLite tables: `kv` (state/settings JSON documents), `accounts`, `sessions`, `audit` (see top of
  `server/index.mjs`).
- Community state (users, media, posts, comments, messages, groups, notifications, collections) is a
  JSON document in `kv`, seeded from `server/seed.json`. Authentication data lives in relational
  tables (`accounts`, `sessions`).
- Uploaded files are stored under `DATA_DIR/uploads` and served at `/uploads/...`.
- Seed photos are copied from `public/images` into `server/assets/images` (credits in
  `server/assets/images/CREDITS.md`).

## 7. Troubleshooting

- `node:sqlite` error → use Node 24 or newer.
- Port already in use → set `PORT` / `TRILORA_PORT`.
- Website shows “TRILORA server unavailable” → start `node server/index.mjs`, check the Vite proxy
  target or `VITE_API_BASE`.
- Mobile app cannot connect → check `MENU -> Server settings` (default is the placeholder
  `https://api.trilora.example/api/v1`), use a reachable HTTPS URL or your LAN IP for local tests, and
  confirm the device has network access.
- Download button missing → make sure the APK exists in `server/downloads/` and `available` is not
  `false` in `server/releases.json`.
