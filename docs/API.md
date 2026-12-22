# TRILORA API (v1)

The TRILORA backend is a single zero-dependency Node.js 24 server: `server/index.mjs`.
It uses the built-in `node:sqlite` database, `node:crypto` scrypt password hashing, disk uploads and
Bearer session tokens. The website and both mobile apps use this same API.

- Base URL (example): `https://api.trilora.example/api/v1`
- Versioning: every endpoint is under `/api/v1`. `GET /api/v1/health` reports `apiVersion: "1"`.
- Content type: `application/json; charset=utf-8` (uploads send base64 JSON).
- Authentication: `Authorization: Bearer <token>`. Tokens come from register, login or demo login and
  stay valid until logout or expiry (`TRILORA_SESSION_DAYS`, default 30 days).
- The server never contacts the original Trilulilu servers. All data lives in TRILORA's own SQLite
  database and uploads folder.

## Response shapes

Most successful read/write responses for authenticated or community actions return a bootstrap-style
payload so clients can refresh their whole state after one request:

```json
{
  "ok": true,
  "apiVersion": "1",
  "state": { "users": [], "media": [], "posts": [], "comments": [], "messages": [], "groups": [], "notifications": [] },
  "currentUserId": "u1",
  "user": { "id": "u1", "username": "andrei", "name": "Andrei Popescu", "role": "admin", "verified": true },
  "role": "admin",
  "token": "optional, on login/register/demo only",
  "createdId": "optional, e.g. new media id",
  "result": { "optional": "small action result, e.g. liked/following" }
}
```

Guest bootstrap (`GET /api/v1/bootstrap` without a token) has `currentUserId: null` and `user: null`.

Errors use a consistent shape and HTTP status codes (400, 401, 403, 404, 409, 413, 415, 429, 500):

```json
{ "ok": false, "error": { "code": "auth.invalid", "message": "Wrong username or password." } }
```

Media titles/descriptions and post/comment/message texts are bilingual objects: `{ "en": "...", "ro": "..." }`.
New uploads from the website or mobile apps set both languages to the same entered text.

## Endpoints

### System

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/health` | no | Service status, API version, time. |
| GET | `/config` | no | Public config: limits, demo login flag, upload max bytes. |
| GET | `/bootstrap` | optional | Full community state. With a valid token also returns `currentUserId`, `user`, `role`. |
| GET | `/releases` | no | Published builds (see below). |
| GET | `/search?q=...` | optional | Search users and media. |

### Authentication and accounts

| Method | Path | Auth | Body |
| --- | --- | --- | --- |
| POST | `/auth/register` | no | `{ username, name, email, password }` |
| POST | `/auth/login` | no | `{ identifier, password }` (username or email) |
| POST | `/auth/demo` | no | `{}` — signs in the demo account when `TRILORA_DEMO_LOGIN=1` |
| POST | `/auth/logout` | Bearer | `{}` — revokes the current token |
| GET | `/auth/me` | Bearer | Current account info |
| POST | `/auth/verify` | no | `{ token }` — verifies the email token |
| POST | `/auth/verify/resend` | Bearer | `{}` |
| POST | `/auth/recover` | no | `{ email }` — returns `resetToken` only when token exposure is on |
| POST | `/auth/reset` | no | `{ token, password }` |
| POST | `/auth/change-password` | Bearer | `{ currentPassword, newPassword }` |

For local development and demos, `TRILORA_EXPOSE_TOKENS=1` returns `verificationToken` and `resetToken`
in API responses so the website account page and apps can show them. Set `TRILORA_EXPOSE_TOKENS=0`
when real email delivery is connected.

### Media and uploads

| Method | Path | Auth | Body / notes |
| --- | --- | --- | --- |
| GET | `/media` | optional | List media; supports filters. |
| GET | `/media/{id}` | optional | One media item. |
| POST | `/media` or `/uploads` | Bearer | Create media item (see fields below). |
| POST | `/media/{id}/like` | Bearer | Toggle like. Returns `result: { liked, mediaId }`. |
| POST | `/media/{id}/view` | optional | Increase view count. |
| POST | `/media/{id}/comments` | Bearer | `{ text }` — add a comment. Returns full payload with `createdId`. |
| DELETE | `/media/{id}` | Bearer (owner/admin) | Delete media. |

Upload body fields:

```json
{
  "type": "image | video | music",
  "title": "required, up to 100 chars",
  "description": "required, up to 2000 chars",
  "category": "funny | animals | sports | travel | city | food | dance | folk | rock | pop | nature | autumn | music | retro | culture",
  "duration": 0,
  "fileName": "photo.jpg",
  "mimeType": "image/jpeg",
  "fileBase64": "<base64 bytes, no data: prefix needed>",
  "thumb": "/images/... optional cover for items without an uploaded file"
}
```

- `duration` is `0` for images and `1..36000` seconds for audio/video.
- Maximum decoded file size: 6 MB (`MAX_UPLOAD_BYTES`), JSON request limit 10 MB.
- Accepted MIME types:
  - image: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
  - music: `audio/mpeg`, `audio/mp4`, `audio/ogg`, `audio/wav`
  - video: `video/mp4`, `video/webm`
- Stored files are written to `DATA_DIR/uploads` and served at `/uploads/<file>` with safe content types.
- Unsafe cover URLs fall back to a local `/images/` asset.

### Users, community and messaging

| Method | Path | Auth | Body / notes |
| --- | --- | --- | --- |
| GET | `/users` | optional | List members. |
| GET | `/users/{username}` | optional | Member profile. |
| PATCH | `/users/me` | Bearer | `{ name, location, bio: { en, ro }, color: "#rrggbb" }` |
| POST | `/users/{username}/follow` | Bearer | Toggle follow. Returns `result: { following }`. |
| POST | `/posts` | Bearer | `{ text }` — create a community post. |
| POST | `/posts/{id}/like` | Bearer | Toggle post like. |
| POST | `/groups/{id}/join` | Bearer | Toggle group membership. |
| GET | `/messages` | Bearer | Conversations for the current account. |
| GET | `/messages/{username}` | Bearer | Conversation with a member. |
| POST | `/messages/{username}` | Bearer | `{ text }` — send a private message. |
| POST | `/messages/{username}/read` | Bearer | Mark conversation read. |
| GET | `/notifications` | Bearer | Notifications for the current account. |
| POST | `/notifications/read` | Bearer | `{ ids: [...] }` or empty to mark all read. |

### Administration

Requires an admin account (`TRILORA_ADMIN_USERNAME`, default `andrei`).

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/stats` | Member/media/comment/message counters. |
| GET | `/admin/users` | Account list with verification state. |
| GET | `/admin/audit` | Recent audit log entries. |
| PATCH | `/admin/users/{id}` | `{ verified: true|false }` (and other moderation flags handled by the server). |

### Releases

`GET /api/v1/releases` returns:

```json
{
  "ok": true,
  "updatedAt": "...",
  "android": {
    "platform": "android", "version": "1.0.0", "fileName": "trilora-android-1.0.0.apk",
    "url": "/downloads/trilora-android-1.0.0.apk",
    "downloadUrl": "https://api.trilora.example/downloads/trilora-android-1.0.0.apk",
    "sizeBytes": 112980, "sha256": "e6b638c7771e1a6a9fb138bfcac6622992c15a658fba4286de316715b1904556",
    "releasedAt": "2026-12-22", "available": true, "minOs": "Android 4.0 (API 14) or newer",
    "instructions": ["..."], "notes": ["..."]
  },
  "ios": { "platform": "ios", "available": false, "reason": "No signed IPA is available...", "sourceUrl": "..." },
  "history": [ { "version": "1.0.0", "releasedAt": "2026-12-22", "platforms": ["Android"], "notes": ["..."] } ]
}
```

`available` becomes `true` only when `server/downloads/<fileName>` exists. `downloadUrl` is built from
`TRILORA_PUBLIC_URL` when set, otherwise from the request host. The website and apps show a download
button only when `available` is true and a URL exists.

## Static routes

| Route | Content |
| --- | --- |
| `/images/<file>` | Seed images bundled in `server/assets/images` (with `CREDITS.md`). |
| `/uploads/<file>` | Files uploaded through the API. |
| `/downloads/<file>` | Release binaries from `server/downloads`. |
| `/` and SPA paths | Built website from `dist/web/` when `TRILORA_SERVE_WEB=1`. |

## Upload example (curl)

```bash
TOKEN=$(curl -s -X POST https://api.trilora.example/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"andrei","password":"trilora2009"}' | node -pe 'JSON.parse(fs.readFileSync(0)).token')

curl -s -X POST https://api.trilora.example/api/v1/media \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"type":"image","title":"Test photo","description":"Uploaded through the API","category":"nature","duration":0,"fileName":"pixel.png","mimeType":"image/png","fileBase64":"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="}'
```

## API test suite

`node server/test-api.mjs` starts the server on a temporary port and data directory and runs 53
checks: health/config/bootstrap, register/login/logout/session, verification, recovery, reset,
password change, media upload (base64), like/comment/delete, posts/likes, follows, messages, groups,
search, cross-client sync with the admin account, admin stats/users/audit, releases, APK download,
CORS and 404 handling.
