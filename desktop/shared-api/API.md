# TRILORA Desktop — shared API contract

Both Windows desktop apps use this contract:

- `desktop/legacy-go/` — `TRILORA-Windows7-x86.exe`, `TRILORA-Windows7-x64.exe` (Go 1.20, Windows 7 SP1 / 8 / 8.1)
- `desktop/modern-rust/` — `TRILORA-Windows10-11-x64.exe` (Rust, Windows 10 / 11 x64)

The contract is identical to the website and mobile apps. No desktop-only server code exists.

## Backend

| Item | Value |
| --- | --- |
| Base URL | `https://gsgtjmlaaegvapowklgz.supabase.co` |
| API key header | `apikey: <publishable key>` (public client key; never a secret or service_role key) |
| Auth header | `Authorization: Bearer <access token>` (only when signed in) |
| JSON header | `Content-Type: application/json` for requests with a body |
| Min TLS | 1.2 (Go: own `crypto/tls` stack; Rust: WinHTTP with `WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2`) |
| User-Agent | `TRILORA-Desktop/2.0.0 (Go; Windows 7/8/8.1)` / `TRILORA-Desktop/2.0.0 (Rust; Windows 10/11)` |

The publishable key is build-time configuration. It is not read from `.env` at runtime.
Set `VITE_SUPABASE_PUBLISHABLE_KEY` in the website env; the desktop apps carry the same
publishable key constant (`api.go` / `api.rs`).

## Bilingual text

Every server text field (`bio`, `text`, `title`, `description`, `name` of groups, `category`
of groups, notification text) is `jsonb` shaped as `{"en": "...", "ro": "..."}`.
`Text.Pick(lang)` / `text_pick(value, lang)` returns the RO value when `lang == "ro"` and it is
non-empty, otherwise EN, otherwise RO. Plain strings are accepted defensively.

## Endpoints

### Auth (Supabase Auth / GoTrue)

| Step | Method and path | Body | Notes |
| --- | --- | --- | --- |
| Resolve username | `POST /rest/v1/rpc/resolve_login_email` | `{"p_identifier":"<username>"}` | Public RPC. Returns the email string. Only called when the identifier has no `@`. |
| Sign in | `POST /auth/v1/token?grant_type=password` | `{"email":"...","password":"..."}` | Returns `access_token`. A 4xx is mapped to `bad_credentials`. |
| Register | `POST /auth/v1/signup` | `{"email":"...","password":"...","data":{"username":"...","name":"..."}}` | Returns `access_token` directly on this project (`mailer_autoconfirm: true`). If no token is returned, the app shows `err.confirm_email`. |
| Sign out | `POST /auth/v1/logout` | empty | Bearer token. The app clears the session token and reloads public state. |

Client-side register validation (both apps): username 3–20 chars `[a-z0-9_]` (lowercased),
non-empty display name and email, email contains `@` and `.`, password at least 6
characters, confirmation matches. Error keys: `fields`, `username_rule`, `email_rule`,
`pass_short`, `pass_match`.

### State read

`POST /rest/v1/rpc/app_state` with body `{}` and the bearer token when signed in.

Returns one JSON object:

| Field | Contents |
| --- | --- |
| `users[]` | `id, username, name, bio, color, location, joined, verified, role, vip, avatar_url, banner_url, tagline, following[], followers[]` |
| `media[]` | `id, type (video/music/image), title, description, userId, category, thumb, fileUrl, mimeType, duration, views, tags[], featured, createdAt, likes[]` |
| `posts[]` | `id, userId, text, createdAt, likes[]` (newest first) |
| `comments[]` | `id, mediaId, userId, text, createdAt` (oldest first) |
| `messages[]` | `id, from, to, text, read, createdAt` (oldest first; only the caller's messages) |
| `groups[]` | `id, name (bilingual), description, thumb, category (bilingual), members[], memberCount` |
| `notifications[]` | `id, icon, text, href, read, createdAt` (only when signed in; `[]` for guests) |
| `currentUserId` | UUID or `null` |
| `version` | `1` |

Signed-out requests are valid and return only public data.

### Mutations (PostgREST RPC, bearer required)

| RPC | Arguments | Result | Used for |
| --- | --- | --- | --- |
| `trilora_add_post` | `p_text` | uuid | Composer on Home |
| `trilora_toggle_post_like` | `p_post_id` | void | Like/Unlike link on post cards |
| `trilora_toggle_media_like` | `p_media_id` | void | Like button on media detail |
| `trilora_add_comment` | `p_media_id`, `p_text` | uuid | Comment form on media detail |
| `trilora_toggle_follow` | `p_username` | void | Follow/Unfollow buttons on Members and Profile |
| `trilora_send_message` | `p_recipient_username`, `p_text` | uuid | Messages compose row |
| `trilora_mark_conversation_read` | `p_other_username` | void | "Mark as read" button in Messages |
| `trilora_mark_notifications_read` | `p_id` (`null` = all) | void | "Mark all as read" in Notifications |
| `trilora_toggle_community` | `p_community_id` | void | Join/Leave on Communities |

After every successful mutation both apps call `app_state` again and repaint from the
server data (no optimistic local mutation). Failed mutations keep the previous state.

### Error mapping

Server JSON is inspected for `msg`, `message`, `error_description` or `error`, plus `code`.
Both apps map the same conditions to the same error keys:

| Condition | Key | UI text |
| --- | --- | --- |
| `invalid login credentials`, or 4xx from token endpoint | `bad_credentials` | Wrong username or password. |
| `user already registered` / `already been registered` | `in_use` | That email or username is already in use. |
| `database error saving new user` | `username_taken` | That username is already taken. |
| `rate limit`, `too many`, HTTP 429 | `rate_limit` | Too many attempts. Try again in a few minutes. |
| code `42501` or `sign in to continue` | `signin` | Sign in to continue. |
| code `P0002` or `profile not found` | `profile_not_found` | Profile not found. |
| `cannot follow yourself` | `follow_self` | You cannot follow yourself. |
| `cannot message yourself` | `message_self` | You cannot message yourself. |
| `write something`, `write a comment`, `write a message` | `post_empty`, `comment_empty`, `message_empty` | localized text |
| Any other HTTP status | `server` (+ status) | Server error (status). |
| Transport error | `network` | Network error. Check your internet connection. |
| Invalid `app_state` JSON | `unexpected` | The server returned an unexpected response. |

Error texts are localized with the `err.<key>` entries in `ui-strings.json`.
Unknown raw server messages are shown unchanged.

## Routes inside the app

Address bar syntax: `trilora://app#/...` is shown; the app accepts plain `#/...`, `/path`,
page names (`video`, `music`, …), the website URL with `#/...`, external URLs (opened in the
default browser) and search words.

| Route | Page |
| --- | --- |
| `#/` | Home: welcome, composer, feed, sidebar stats/browse/about |
| `#/video`, `#/music`, `#/images` | Media lists from `media[]` by type |
| `#/media/<id>` | Media detail, description, external file link, like, comments |
| `#/members` | Members list with Follow/Unfollow |
| `#/profile/<username>` | Profile card, stats, actions, user's posts |
| `#/messages?to=<username>` | Conversations, thread, compose row, mark as read |
| `#/communities` | Communities with Join/Leave |
| `#/notifications` | Notifications and Mark all as read |
| `#/search` | Local search over loaded users/posts/media (query comes from toolbar) |
| `#/faq`, `#/downloads`, `#/rules`, `#/about` | Static and download pages |
| `#/account`, `#/account?register=1` | Sign in / Create account / Account |

Unknown routes show "Page not found" with a link to Home.
Normalization rules live in `state.go` (`NormalizeAddress`) and `state.rs` (`normalize_address`);
both have unit tests with the same cases.

## UI contract

Both apps implement the same 2009 browser shell and the same actions:

- Layout: native menu bar (File, Edit, View, History, Bookmarks, Tools, Help), toolbar
  (Back, Forward, Reload, Home, address bar + Go, search box + Search), tabs bar with close
  `x` and `+` (up to 8 tabs, each with own history and scroll), bookmarks bar, content
  viewport with wheel/keyboard scrolling and painted scrollbar, status bar.
- Status bar: status/error text on the left; on the right `TRILORA Desktop 2.0.0`,
  language toggle (`RO`/`EN` or `EN`/`RO`) and theme toggle (Light/Dark/System), both clickable.
- Click actions: `nav:<route>`, `ext:<url>`, `act:<command>[:<arg>]` where command is one of
  `signin`, `register`, `logout`, `post`, `like_post`, `like_media`, `comment`, `follow`,
  `unfollow`, `join`, `leave`, `message`, `mark_read`, `mark_all`, `refresh`, `newtab`,
  `closetab`, `selecttab`, `lang_toggle`, `theme_cycle`.
- Enter inside an edit triggers its default action: address → Go, search → Search,
  login → Sign in, register → Create account, composer → Post, comment → Send,
  message → Send, recipient → focus message.
- Network calls run on a worker thread (goroutine / OS thread) and are delivered to the UI
  through a timer, so painting is not blocked by HTTP.
- Settings file: `%APPDATA%\TRILORA\settings.ini` with `lang=en|ro` and
  `theme=light|dark|system`. System theme reads
  `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\AppsUseLightTheme`.
- Bilingual strings: `desktop/shared-api/ui-strings.json` (233 keys, `[en, ro]`).
  The Go build keeps the same table in `legacy-go/strings.go` and exports the JSON; the Rust
  build includes the JSON at compile time (`include_str!`). A Go test verifies every key has
  both languages; a Rust test verifies the JSON table.
- Download links inside the app point to
  `https://ianrex933464.github.io/trilora-social/downloads/windows/<file>` (GitHub Pages) and
  the downloads page opens in the default browser.

## Downloads and distribution

| File | Build | Target |
| --- | --- | --- |
| `TRILORA-Windows7-x86.exe` | `desktop/legacy-go` (GOARCH=386) | Windows 7 SP1 / 8 / 8.1, 32-bit |
| `TRILORA-Windows7-x64.exe` | `desktop/legacy-go` (GOARCH=amd64) | Windows 7 SP1 / 8 / 8.1, 64-bit |
| `TRILORA-Windows10-11-x64.exe` | `desktop/modern-rust` (x86_64-pc-windows-gnu/msvc) | Windows 10 / 11, 64-bit |
| `TRILORA-Setup.exe` | `desktop/installers` (Go 386) | Detects the version and installs the right build |
| `TRILORA-Desktop-2.0.0.zip` | bundle | Setup + three builds |

The installer verifies the SHA-256 of downloadable builds (embedded with `-ldflags -X`).
Release binaries are unsigned; Windows SmartScreen may show a warning.

Machine-readable endpoint list: `desktop/shared-api/endpoints.json`.
