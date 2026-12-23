# TRILORA API (Supabase)

All TRILORA clients (website, Android, iOS) talk directly to the same Supabase project.

- **Project URL:** `https://gsgtjmlaaegvapowklgz.supabase.co`
- **REST (PostgREST):** `https://gsgtjmlaaegvapowklgz.supabase.co/rest/v1`
- **Auth (GoTrue):** `https://gsgtjmlaaegvapowklgz.supabase.co/auth/v1`
- **Storage:** `https://gsgtjmlaaegvapowklgz.supabase.co/storage/v1`
- **Client key:** `apikey: sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0` (public; safe in client code)

Send `Authorization: Bearer <access_token>` for signed-in requests. Row Level Security enforces
permissions for every table and RPC. The secret key is never used by clients.

## Auth

| Action | Request |
| --- | --- |
| Register | `POST /auth/v1/signup` with `{"email","password","data":{"username","name"}}` |
| Login | `POST /auth/v1/token?grant_type=password` with `{"email","password"}` |
| Refresh | `POST /auth/v1/token?grant_type=refresh_token` with `{"refresh_token"}` |
| Logout | `POST /auth/v1/logout` with Bearer token |
| Recover | `POST /auth/v1/recover` with `{"email"}` (needs SMTP configured) |

The signup trigger creates the profile and a welcome notification. Tokens are short-lived JWTs
(1 hour) with refresh tokens.

Login by username: call `rpc/resolve_login_email` with `{"p_identifier":"username"}` and use the
returned email in the password grant.

### Example

```bash
BASE=https://gsgtjmlaaegvapowklgz.supabase.co
KEY=sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0
EMAIL=$(curl -s -X POST "$BASE/rest/v1/rpc/resolve_login_email" \
  -H "apikey: $KEY" -H "Content-Type: application/json" \
  -d '{"p_identifier":"your_username"}' | tr -d '"')
TOKEN=$(curl -s -X POST "$BASE/auth/v1/token?grant_type=password" \
  -H "apikey: $KEY" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"your-password\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
```

## RPC functions

Call with `POST /rest/v1/rpc/<name>`, `apikey` header, optional `Authorization: Bearer <token>`,
and a JSON object of named arguments.

| Function | Arguments | Returns | Who |
| --- | --- | --- | --- |
| `app_state` | none | JSON state: users, media, posts, comments, messages, groups, notifications, collections, currentUserId | anon + authenticated (RLS filters private parts) |
| `resolve_login_email` | `p_identifier` | email string or null | anon |
| `trilora_add_post` | `p_text` | new post uuid | authenticated |
| `trilora_toggle_post_like` | `p_post_id` | void | authenticated |
| `trilora_toggle_media_like` | `p_media_id` | void | authenticated |
| `trilora_add_comment` | `p_media_id`, `p_text` | new comment uuid | authenticated |
| `trilora_toggle_follow` | `p_username` | void | authenticated |
| `trilora_send_message` | `p_recipient_username`, `p_text` | new message uuid | authenticated |
| `trilora_mark_conversation_read` | `p_other_username` | void | authenticated |
| `trilora_mark_notifications_read` | `p_id` (nullable) | void | authenticated |
| `trilora_toggle_community` | `p_community_id` | void | authenticated |
| `trilora_register_media` | `p_type`, `p_title`, `p_description`, `p_category`, `p_thumb`, `p_file_url`, `p_mime_type`, `p_duration` | new media uuid | authenticated |
| `admin_list_users` | none | JSON array with emails and upload counts | admin only |
| `admin_stats` | none | JSON counters | admin only |

Bilingual fields (`title`, `description`, `text`, `bio`, `name`) are JSON objects `{"en":"…","ro":"…"}`.
Likes in `app_state` are arrays of user ids; each user has `following` and `followers` arrays.

### Examples

```bash
# read state as a signed-in user
curl -s -X POST "$BASE/rest/v1/rpc/app_state" \
  -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{}'

# create a post
curl -s -X POST "$BASE/rest/v1/rpc/trilora_add_post" \
  -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"p_text":"Hello TRILORA"}'

# like a media item / follow a user
curl -s -X POST "$BASE/rest/v1/rpc/trilora_toggle_media_like" \
  -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"p_media_id":"<uuid>"}'

curl -s -X POST "$BASE/rest/v1/rpc/trilora_toggle_follow" \
  -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"p_username":"andrei"}'
```

## Direct table reads

Public data can be read with PostgREST filters (RLS applies):

```bash
curl -s "$BASE/rest/v1/profiles?select=id,username,name,bio,color&order=created_at" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/posts?select=*,likes(user_id)&order=created_at.desc" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/communities?select=*,community_members(user_id)" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/app_releases?select=*&order=released_at.desc.nullslast" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/faq?select=*&order=sort_order" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/rules?select=*&order=sort_order" -H "apikey: $KEY"
curl -s "$BASE/rest/v1/announcements?select=*&published=eq.true" -H "apikey: $KEY"
```

Private tables (`messages`, `notifications`, `friendships`, `reports`) return only rows the
caller is allowed to see. Anonymous reads of `messages` return `[]`.

## Storage upload

1. Upload the file to `POST /storage/v1/object/trilora-media/<user_uuid>/<file>` with headers
   `apikey`, `Authorization: Bearer <access_token>`, `Content-Type: <mime>`. The first folder
   must equal the user's id (enforced by the Storage policy).
2. Public URL:
   `https://gsgtjmlaaegvapowklgz.supabase.co/storage/v1/object/public/trilora-media/<user_uuid>/<file>`
3. Register the media row with `trilora_register_media` (`p_thumb`, `p_file_url`, etc.).

Limit: 6 MB. Types: JPEG, PNG, WebP, GIF, MP3, M4A, OGG, WAV, MP4, WebM.

## Releases payload

The website `GET /releases` adapter (and mobile clients) read `app_releases` and build:

```json
{
  "ok": true,
  "android": {
    "platform": "android",
    "name": "TRILORA for Android",
    "version": "1.0.0",
    "fileName": "trilora-android-1.0.0.apk",
    "downloadUrl": "https://github.com/Ianrex933464/trilora-social/releases/download/v1.0.0/trilora-android-1.0.0.apk",
    "available": true,
    "sizeBytes": 117076,
    "sha256": "a17378c10c6baa47461cf8e9b28c5173e3dc10b8bf77b8b0f656257f86190547"
  },
  "ios": { "platform": "ios", "available": false, "sourceUrl": "https://github.com/Ianrex933464/trilora-social/tree/main/apps/ios" },
  "history": [ { "version": "1.0.0", "releasedAt": "2026-12-22", "platforms": ["Android", "iOS"], "notes": ["…"] } ]
}
```

## Legacy Node API

`server/index.mjs` is the earlier local API (`/api/v1/...`). It is kept for reference only and
is not used by the current website or mobile apps.
