# TRILORA — Historical Wayback Machine Research

Research date: 21 December 2026
Primary design target: **2009–2012 Trilulilu**, with the **2011–2012 homepage** as the main reference.

This document records what was actually accessed. It separates visual renders from raw archived HTML so that no unavailable capture is described as inspected.

---

## 1. Method and sources

Research sources:

1. The year indexes requested in the brief:
   - `https://web.archive.org/web/2007/https://trilulilu.ro/` through `https://web.archive.org/web/2015/https://trilulilu.ro/`
   - `https://web.archive.org/web/*/http://www.trilulilu.ro/`
   - `https://web.archive.org/web/*/https://www.trilulilu.ro/`
2. The Wayback CDX index for `trilulilu.ro/`, filtered to `statuscode:200` and `mimetype:text/html`, to select real captures.
3. Raw archived HTML (`/web/<timestamp>id_/http://www.trilulilu.ro/`) for one representative capture per year, saved in `research/raw/`.
4. Archived CSS for the 2012 capture: `common.css`, `__common.css` and `www.css` (downloaded from `static.trilulilu.ro` through Wayback).
5. Full browser rendering of the 31 December 2012 capture. This produced the clean reference screenshot `research/shots/wayback-2012-header.png`.
6. Partial browser rendering of the 1 October 2009 capture (`research/shots/wayback-2009.png`).
7. Archived page text returned for the 2010, 2011 and 2012 captures.

Archive limits found during research:

- The Wayback Machine returned `429 Too Many Requests` for several rapid asset requests. Requests were retried with delays. All nine annual homepage captures below were eventually retrieved as raw HTML.
- The 2009 render is only partial. The Flash-era header and logo did not load, and a stale archived session produced the message that user `rbdforever` does not exist. Navigation colours and the search area were still visible.
- The 2010 capture timed out in the cloud browser. Its archived text and raw HTML were inspected, but no clean visual render was made.
- The 2007, 2008, 2013, 2014 and 2015 captures were inspected as raw archived HTML and extracted text, not as clean visual renders.
- Profile, single-media, gallery, upload, login and registration pages were not separately rendered for every year. Findings for those areas come from the homepage links, forms and archived CSS. They are marked as such below.
- Image generation was unavailable. The TRILORA demo therefore uses freely licensed Wikimedia Commons photographs. Credits are in `public/images/CREDITS.md`.

---

## 2. Historical reference list and exact capture dates

| Year | Capture (UTC) | Archived page URL | How it was inspected |
|---|---|---|---|
| 2007 | 2007-10-01 15:31:02 | https://web.archive.org/web/20071001153102/http://www.trilulilu.ro/ | Raw HTML + text; CSS links |
| 2008 | 2008-10-01 11:24:32 | https://web.archive.org/web/20081001112432/http://www.trilulilu.ro/ | Raw HTML + text; inline styles |
| 2009 | 2009-10-01 01:17:23 | https://web.archive.org/web/20091001011723/http://www.trilulilu.ro/ | Raw HTML + text; partial browser render |
| 2010 | 2010-12-31 05:19:54 | https://web.archive.org/web/20101231051954/http://www.trilulilu.ro/ | Archived text + raw HTML |
| 2011 | 2011-12-31 20:44:48 | https://web.archive.org/web/20111231204448/http://www.trilulilu.ro/ | Archived text + raw HTML + CSS |
| 2012 | 2012-12-31 06:46:51 | https://web.archive.org/web/20121231064651/http://www.trilulilu.ro/ | Full browser render + raw HTML + CSS |
| 2013 | 2013-07-01 03:53:33 | https://web.archive.org/web/20130701035333/http://www.trilulilu.ro/ | Raw HTML + text; CSS links |
| 2014 | 2014-12-02 02:51:38 | https://web.archive.org/web/20141202025138/http://www.trilulilu.ro/ | Raw HTML + text |
| 2015 | 2015-12-01 00:28:26 | https://web.archive.org/web/20151201002826/http://www.trilulilu.ro/ | Raw HTML + text |

Additional indexes used:

- CDX query: `https://web.archive.org/cdx/search/cdx?url=trilulilu.ro/&from=2007&to=2015&output=json&filter=statuscode:200&filter=mimetype:text/html&collapse=timestamp:6&fl=timestamp,original,statuscode`
- CDX monthly sample for 2012–2015: saved as `research/cdx-2012-2015.json`.
- Archived CSS base: `https://web.archive.org/web/20121231064651cs_/http://static.trilulilu.ro/compiled/`

Local evidence:

- `research/raw/2007.html` … `research/raw/2015.html`
- `research/raw/common2012.css`, `research/raw/www2012.css`
- `research/shots/wayback-2012-header.png` — clean 2012 homepage render
- `research/shots/wayback-2012.png` — 2012 with Wayback overlays
- `research/shots/wayback-2009.png` — partial 2009 render
- `research/image-credits.json`

---

## 3. Design comparison by year

### 2007 — Early video-sharing site

- **Homepage:** centred page on a patterned background (`bg_normal.gif`), with a Flash header film (`trilulilu_toamna.swf`, 985×175), a search block, a horizontal navigation bar, a row of sorting tabs and a dense list of clips.
- **Header / logo:** top utility links were `Inregistrare | Contul meu | Ajutor | Recomanda site-ul | Log In`. A `.trilulilu_logo` block and a `#logo.trilulilu` block were present, with `logo.gif` and `trilu.gif` as assets. The visual logo was not rendered.
- **Navigation:** `Acasa · Video · Imagini · Audio · Shows · Upload`. Secondary sort tabs: `Cele mai recente · Cele mai vizionate · Cele mai tari · Cele mai comentate`.
- **Background / panels:** patterned `bg_normal.gif`; light content panels with images, star ratings and view/comment counts.
- **Search:** a search form with a type selector (`Orice tip`, `in Video`, `in Imagini`, `in Audio`).
- **Content:** `Cele mai tari filmulete` list with small thumbnails, bold titles, uploader, comment count and view count. Sections for `Video` and audio appeared further down.
- **Profiles / video / music / images / upload / footer / sidebar / login:** these were reached through homepage links; their individual pages were not rendered. Login was a POST form to `login.trilulilu.ro/login`. Upload was a top-level navigation item. Footer had a second search form. Sidebar did not exist in the modern sense; the page was a broad list layout.
- **Takeaway:** playful, busy, Flash-driven, with pink/green branding. Important for the early DNA, but too old to be the primary layout.

### 2008 — Early community interface

- **Homepage:** contest banner strip at the top (`Superstar Online`), utility links, video/image/audio/playlist tabs, then `Cele mai tari filmulete trilulilu`.
- **Header / logo:** `#header`, `#logo`, `#menu`, `#top_menu`, `#top_search`. Header used `general_style.css`.
- **Navigation:** `Acasa · Video · Imagini · Audio · Grupuri · Shows · Upload`, plus a playlist tab. Utility links included `Inregistrare`, `Superstar Online`, `Recomanda`, `Blog`, `Shop`, `Log in`.
- **Background / panels:** base palette included grey-blue `#838896` and `#aaaaaa` borders; dense thumbnail grid/list on a light page.
- **Content:** small thumbnails with star ratings, comment counts and a `Video` category bar; a Yahoo-style `Faze tari` list.
- **Profiles / media / galleries / upload / search / footer / sidebar / auth:** community (`Grupuri`), playlists and upload were first-class navigation items. Search existed in the header and footer. Individual pages were not rendered. No separate sidebar architecture yet.
- **Takeaway:** the community layer arrives (groups, playlists, stars). The layout is still list-heavy and lighter than the later “white panel on textured grey” design.

### 2009 — Classic community experience

- **Homepage:** `Cele mai tari filmulete trilulilu` list with four thumbnail columns, view/comment metadata, a category strip for `Video` and further media rows. Browser render was partial because of missing Flash and a stale session, but the header tabs were visible.
- **Header / logo:** `#header`, `#logo`, `.header_rightside`, `#top_search`, `.bg_search`, `.search_field`. Top links were `Publicitate video | Inregistrare / Login`. The header logo used browser-specific `logo_ie.jpg`, `logo_firefox.jpg`, `logo_safari.jpg` assets.
- **Navigation:** the signature rounded tab bar: **`Acasa` in green**, then **`Video · Audio · Imagini · Grupuri` in raspberry/magenta**, and **`Upload` in black**. A smaller utility row above included `Video`, `Audio`, `Imagini`, `Playlist`.
- **Background / panels:** white page with fine grey borders; tab shape and saturated green/pink/black are the strongest identifying features. Palette accents `#838896` and `#aaaaaa` remained in inline styles.
- **Search:** a wide field with a rounded blue border and a category selector in the top-right header.
- **Content:** category rows with small thumbnail grids and bold text links; `RSS Feed` icon.
- **Profiles / media pages / galleries / upload / footer / sidebar / login:** profile and media links, playlist, groups, upload and login were present in navigation. Individual pages were not rendered. Sidebar was limited.
- **Takeaway:** the 2009 tab bar is the most instantly recognisable single element of the classic era. It directly informs the TRILORA primary navigation.

### 2010 — Mature classic website design

- **Homepage:** white rounded container (`#container_wrapper`) over a light grey background. A top tab row, then `Cele mai tari filmuleţe` with 4 columns of thumbnails, then sidebar boxes `Cei mai trilulilu utilizatori` and `Cele mai trilulilu grupuri`.
- **Header / logo:** `.bg_header`, `#header`, `#header-left.logo`, a small logo variant, `trilu_logo.png`, `menu_shadow.png`. The header included a three-type search prompt: `Alege ce vrei sa cauţi. Video Muzică Imagini Playlist-uri Membri`.
- **Navigation:** `Acasă · Video · Muzică · Imagini · Membri · Upload`, with special `Trilulilu De Crăciun` branding at the top. “Audio” was renamed “Muzică”.
- **Background / panels:** grey page around a white sheet; content blocks separated by thin borders; thumbnail cards with duration badges, titles, usernames and view/like counters.
- **Search:** header search with radio/type selector and a separate footer search.
- **Footer:** `Informatii Trilulilu`, `Urmareste-ne!`, report link and social links were present in the archived markup.
- **Profiles / video / music / images / upload / registration / login:** reachable from main navigation and header (`Înregistrare!`, `Intră în cont`). Individual pages were not visually inspected.
- **Takeaway:** the structure that 2011–2012 refines is already here: fixed-width white sheet, thumbnail grids, right-hand ranking boxes, holiday branding.

### 2011 — Original social networking layout

- **Homepage:** recommendation row `Colecţii recomandate`; `Cele mai tari filmuleţe` 4-column grid; `VIDEO` section with more thumbnails and a `MUZICĂ` playlist with play icons; `CANALE` section.
- **Header / logo:** white header with the green/pink lowercase trilulilu wordmark. Links `Înregistrare`, `Intră în cont`; primary nav `Acasa · Video · Muzică · Imagini · Jocuri · Membri · Upload`.
- **Secondary navigation:** tab strip `Cele mai tari · Activitate prieteni · Recomandări · Abonamente` — a clear social-network layer.
- **Background / panels:** white rounded container on textured grey; thin light-grey rules; uppercase section headings; 4-up thumbnails; green category bars.
- **Sidebar:** `Cei mai trilulilu utilizatori` ranking and login/social box.
- **Search:** header search field.
- **Profiles / media / upload / login:** profile links use a short `/username` form; upload and login are header actions. Media pages not separately rendered.
- **Takeaway:** first fully social layout. The tab strip, collections, icon playlist and user ranking are core references.

### 2012 — Classic video and music community (primary reference)

Fully rendered and measured from the live archive.

- **Homepage:** grey textured background (`pattern.jpg`) → white rounded 980px sheet with 20px inner gutters. Top tab row → `COLECŢII RECOMANDATE` 4-up row → two-column body: 620px main column + ~300px sidebar.
- **Header:** white horizontal bar, around 53px high. Logo left, playlist/quick-list button, wide search field with magnifier, text navigation, then a grey bordered login button on the right.
- **Logo:** lowercase wordmark; the first part is leaf green, the second part is raspberry pink. In TRILORA this becomes the original `trilo` + `ra` two-tone wordmark.
- **Navigation:** `Acasa · Video · Muzică · Imagini`; login button `Inregistrare/Login`. Quick-list bar appears at the bottom with prev/play/next/trash/minimize controls.
- **Tabs:** `CELE MAI TARI` active (white), then `ACTIVITATE PRIETENI`, `RECOMANDARI`, `POSTARI NOI` on a pale blue gradient with 1px borders and small corner radius.
- **Background / panels:** `#d7d7d5`-like grey paper texture, white content sheet, light `#eee` dividers, pale blue `#eef6fb` / `#dcebf7` panels, black text headings.
- **Content panels:** 4-up video cards with 126–130px wide thumbnails, dark duration badge at top-right, 2-line bold title, grey uploader, small view and like icons. Green `VIDEO` and `MUZICA` category bars hold a section label and tiny pixel-cartoon mascots at the edges. Music is a compact list with round play buttons and durations.
- **Sidebar:** `Mesaje promovate (ultimele 24 ore)` with a saturated pink header, pale blue body, small avatars, bold names, yellow `VIP` badges, scrollable area and a pagination triangle. Below: a blue gradient Facebook login button. Next: `Cei mai trilulilu utilizatori` with a green header. This column is the engine of the social feel.
- **Profiles:** links form `/profil/<username>`; profile cards use avatars and VIP labels. Profile pages were not rendered.
- **Video pages:** links form `/<category>/<slug>`; cards carry duration, views, likes. Watch pages were not rendered.
- **Music pages:** links form `/muzica-<genre>/<slug>`; play action adds to quick-list. Track pages were not rendered.
- **Image galleries:** present through `Imagini` and image links in promoted messages; gallery pages were not rendered.
- **Upload:** not in the 2012 top nav (it sits behind login/quick actions); the upload flow was not rendered.
- **Search:** header search to `cauta.trilulilu.ro`, with field + icon button. Custom search page was not rendered.
- **Footer:** minimal inside the sheet; partner/ads links at the very bottom (Hostway, Sati, Zonga). Not a large modern footer.
- **Login / registration:** combined link `Inregistrare/Login` in the header and a blue Facebook login button in the sidebar. The actual login page was not rendered.
- **Takeaway:** this is the clearest, most complete reference. It balances the 2009 pink/green tab personality with the mature white-sheet layout and a real social right rail.

### 2013 — Later nostalgic interface

- Raw HTML is essentially the same 2012 shell: `Acasa · Video · Muzică · Imagini`, tabs `Cele mai tari`, `Activitate prieteni`, `Recomandări`, `Postări noi`, same compiled `common.css` / `__common.css` / `www.css` and the same quick-list.
- The homepage still leads with collections, `Cele mai tari filmuleţe`, a music playlist, promoted statuses and top users.
- This confirms 2012 as a stable design system rather than a one-off capture.
- No clean browser render was made; individual pages were not rendered.

### 2014 — Historical design evolution

- Clear redesign toward a Bootstrap-style layout: `navbar navbar-fixed-top`, brand in `#logo`, hamburger category menus (`Muzică`, `Film`, `Haioase`, `Kids`, `Lifestyle`, `Altele`), mega-menu columns (`Muzică Românească`, `Muzică Live`, `Videoclipuri`, etc.).
- Content switches to large modern cards with 450×285 thumbnails, wide hero spacing and a `#Romania` trend strip.
- Palette and structure become cleaner and more contemporary. The dense white-sheet community look is gone.
- Not used as a primary design source. It marks the end of the classic era.

### 2015 — Final period of the classic-era design

- Same Bootstrap-based system as 2014 with updated compiled CSS and the same category mega-menu, large thumbnails and hero cards.
- `TRENDS:` chips, large `{{title}}` templates and wide card grids are present.
- No return to the 2009–2012 layout. Not used as a primary design source.

### Most recognisable classic Trilulilu appearance

1. **First:** 2011–2012 white rounded sheet on grey paper texture, two-tone green/pink lowercase wordmark, 4-up video thumbnails, green section bars and pale-blue/pink social sidebar.
2. **Second:** 2009 green `Acasa` tab plus magenta `Video/Audio/Imagini/Grupuri` tabs and black `Upload` tab.
3. **Third:** 2007–2008 early list layout with sort tabs and tiny stars.

TRILORA combines the first two: the **2011–2012 sheet layout** plus the **2009 rounded pink/green/black navigation tabs** adapted into the top nav.

---

## 4. Selected primary design year

**Primary: 2012.** Supporting references: **2011** (secondary tabs and collections) and **2009** (saturated pink/green tab identity).

Why 2012:

- It is the most complete and verifiable render.
- It contains the strongest social cues: activity tabs, status posts, promoted messages, top users, quick-list, comments, follow-style user links.
- Its fixed-width white sheet, dense grids and Arial 12px typography feel unmistakably late-2000s Romanian web.
- It can be adapted to responsive mobile without changing its visual language.

---

## 5. Color palette

Measured from archived 2012 CSS (`common.css`, `__common.css`, `www.css`) and the 2012 render, plus the 2009 tab render.

| Role | Light theme | Source / note |
|---|---|---|
| Page background | `#d7d8d6` with subtle noise | grey paper texture behind the sheet |
| Main sheet | `#ffffff` | white rounded container |
| Soft panel | `#f1f2f2` / `#f7f7f7` | archived CSS values |
| Hairline border | `#dcdcdc` / `#eeeeee` | archived CSS values |
| Body text | `#444444` | archived `body { color: #444 }` |
| Strong text | `#222222` | archived headings |
| Muted text | `#777777` | usernames and metadata |
| Link blue | `#1468a3` | archived CSS `a { color: #1468a3 }` |
| Leaf green | `#a1cb2f` | archived SVG/CSS accent, category bars, active 2009 tab |
| Deep green | `#7da51c` | gradient end, hover |
| Raspberry pink | `#d3006d` | archived `#D3006D` |
| Deep pink | `#aa0055` | archived `#AA0055`, tab gradient end |
| Tab gradient | `#e7f1f9 → #c7dcec` | inactive blue tabs |
| Social blue | `#4c69ba → #3b5390` | adapted from the blue social login button |
| VIP gold | `#f5cf1b` text on dark | VIP badges |
| Orange (alerts/upload) | `#f08400` / `#d66b00` | archived accents |

Dark theme is a TRILORA addition, not a historical claim. It keeps the same accent greens/pinks and swaps paper for charcoal:

| Role | Dark theme |
|---|---|
| Page background | `#151719` with subtle texture |
| Main sheet | `#222527` |
| Soft panel | `#2b2f32` |
| Hairline border | `#3a3f43` |
| Body text | `#e7e3da` |
| Strong text | `#ffffff` |
| Muted text | `#a9a59d` |
| Link blue | `#72b8e6` |
| Green | `#a4cf38` |
| Pink | `#f0489c` |
| Input background | `#191c1e` |
| Tab gradient | `#2f363b → #293136` |

---

## 6. Typography references

Archived CSS, 2012:

```css
body {
  font-family: Arial, Tahoma, Helvetica, sans-serif;
  font-size: 12px;
  color: #444;
  line-height: 20px;
}
```

- **Base:** Arial/Tahoma/Helvetica, 12px, 20px line height.
- **Section headings:** Arial, normal weight, uppercase, 18px, black, 1px `#eee` bottom rule.
- **Tab labels:** bold uppercase 11px.
- **Card titles:** bold 12px, line-height 13px, two lines maximum, `#222`.
- **Metadata / usernames:** 11px, `#555`–`#777`.
- **Buttons:** bold 11–12px, small 2–3px radius, pale gradients.
- **Inputs:** 12px Arial, white/very light grey, blue-grey 1px border.
- No web fonts, no large display type, no rounded modern cards.

TRILORA keeps these rules exactly. The logo is the only display element.

---

## 7. Navigation reference

Historical:

- 2009: green active `Acasa`, magenta `Video`, `Audio`, `Imagini`, `Grupuri`, black `Upload`; utility links above (`Publicitate video`, `Inregistrare / Login`); wide search field at top right.
- 2011–2012: white header with logo, quick-list, search, `Acasa · Video · Muzică · Imagini`, login button.
- 2012 secondary tabs: `Cele mai tari · Activitate prieteni · Recomandări · Postări noi`.

TRILORA primary navigation (desktop):

- Slim top utility strip: welcome text left; `Upload` and `Help` links, language toggle `EN | RO`, theme toggle right.
- Main white header: two-tone `trilora` logo → quick-list button → search field with type dropdown → rounded tab nav (`Home` green active; `Video`, `Music`, `Images`, `Groups` raspberry; `Upload` black when logged in) → auth button / user menu.
- Inside the sheet: secondary tab strip `Hottest · Friends activity · Recommendations · New posts`, horizontally scrollable on mobile.
- Footer: compact dark strip with sitemap, language/theme, copyright, “classic 2009–2012 layout” line.

---

## 8. Homepage layout specification (TRILORA)

Desktop ≥ 1000px:

1. **Top utility strip** — 26px, dark charcoal gradient, light text, pink/green accents; welcome left, language/theme right.
2. **Main header** — white, 68px; max-width 1000px centred.
   - Logo `trilora` (green `trilo` + pink `ra`), 30px bold lowercase.
   - Small quick-list button.
   - Search field (240–300px) with category select and magnifier.
   - Rounded nav tabs.
   - Login/Register button or user menu.
3. **Page sheet** — 1000px total outer width, 20px gutters, white, top corners rounded 4px, on the grey paper background.
4. **Secondary tabs** — 4 tabs, 38px tall.
5. **Primary column (620px)**:
   - `Recommended collections` heading + 4 collection cards (90px cover, title, type, hours, uploader).
   - `Hottest videos` heading + 4-column thumbnail grid (each card ~142px wide, 4:3 thumbnail, duration badge, 2-line title, uploader, views and likes).
   - Green `VIDEO` category bar + “more videos” list (thumbnail + title + uploader + duration).
   - Green `MUSIC` category bar + 6-row playlist with circular play buttons.
   - Blue/berry `IMAGES` category bar + 4-image gallery grid.
   - Status feed appears on the `New posts` / `Friends activity` tabs.
6. **Sidebar (300px, right)**:
   - Social panel with pink header (`Community updates`) and pale blue body: composer or login CTA, scrollable promoted posts, like links, pagination.
   - Blue gradient “Join TRILORA” button.
   - `Top TRILORA users` with green header, numbered list, small avatars, VIP badges.
   - `Top groups` with green header and 5 rows.
   - Compact retro ad block (“TRILORA recommends”).
7. **Quick-list bar** — fixed bottom, 42px, dark gradient, appears when a track/video is queued; controls prev/play/next, now-playing title, count, trash and minimise.
8. **Footer** — dark charcoal, 4 columns of small links, language/theme toggles, historical note and credits link.

Density: base 12px text; 12–20px vertical gaps; 1px borders; 2–4px radii. No large hero, no oversized whitespace, no glass effects.

---

## 9. Mobile layout specification (TRILORA adaptation)

The archived site was fixed-width desktop and did not provide a responsive mobile layout. This is a new adaptation that preserves the same visual system.

- **≤ 1000px:** sheet becomes full-width with 12px gutters; columns become `minmax(0,1fr) 280px`; header padding tightens.
- **≤ 860px:** single column. Main column first, sidebar below. Collections stay 4-up until 700px. Search may move to its own row.
- **≤ 700px:**
  - Utility strip simplified; language and theme controls stay.
  - Header two rows: logo + auth on row one; search on row two; nav tabs in one horizontally scrollable row.
  - Collections: 2 columns.
  - Video grid: 2 columns; images grid: 2 columns.
  - Quick-list remains fixed at the bottom, with two-line max title.
  - Secondary tabs scroll horizontally; no wrap.
  - Sidebar boxes stack in this order: community updates, top users, top groups, recommendations.
- **≤ 420px:** tighter gutters (8px), smaller logo (25px), 2-column grids with smaller titles, buttons full width where needed, modal fills almost the whole screen.
- Touch targets at least 34px tall. Font sizes never below 11px.
- Body gets bottom padding when quick-list is visible.

---

## 10. What TRILORA takes from the archive

Taken directly:

- White sheet on grey paper texture; 1000px fixed width.
- Two-tone green/pink lowercase wordmark idea, redrawn as **trilora**.
- White header with search-left/nav-right structure.
- Green active tab + raspberry tabs + black upload tab (2009), restyled to the 2012 header.
- Pale blue secondary tabs, active white tab.
- Uppercase, normal-weight 18px section headings with hairline rules.
- 4-up video cards with duration badges, view/like counters, 2-line bold titles.
- Green category bars with white bold labels and small pixel mascots (original mascot illustrations).
- Pink-header promoted/community panel with pale blue body, avatars and VIP badges.
- Green-header top users list.
- Circular green play buttons, durations, quick-list bottom bar.
- Arial 12px typography, dense metadata, 1px borders, small radii.

TRILORA additions required by the brief:

- Original TRILORA branding and content (no copied Trilulilu logo, mascot art or user data).
- English default, full Romanian translation, one-click language switch.
- Light and dark themes.
- Real social interactions persisted in `localStorage`: register/sign in, demo account, status posts, likes, comments, follows, messages, notifications, upload form, global quick-list, search, profile and media pages, groups.

Not carried over:

- Facebook login, third-party ad scripts, Flash content, external tracking, Zonga/Hostway branding.
- 2014–2015 Bootstrap redesign.
