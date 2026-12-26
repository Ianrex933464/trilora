// Page renderers for the Rust modern build. Mirrors desktop/legacy-go/pages_windows.go.
use crate::platform::*;
use crate::state::*;
use crate::strings::*;
use crate::ui::*;
use serde_json::Value;

fn section_key_for_media(kind: &str) -> (&'static str, &'static str) {
    match kind {
        "video" => ("video.title", "#/video"),
        "music" => ("music.title", "#/music"),
        _ => ("images.title", "#/images"),
    }
}

impl<'a> Canvas<'a> {
    fn st(&self) -> State {
        self.app.state.clone()
    }

    pub fn paint_page(&mut self, loc: &Loc, _width: i32) -> i32 {
        match loc.path.as_str() {
            "/" => self.page_home(),
            "/video" => self.page_media_list("video"),
            "/music" => self.page_media_list("music"),
            "/images" => self.page_media_list("image"),
            "/media" => {
                let id = loc.seg(1).to_string();
                self.page_media_detail(&id)
            }
            "/members" => self.page_members(),
            "/profile" => {
                let name = loc.seg(1).to_string();
                self.page_profile(&name)
            }
            "/messages" => {
                let to = loc.get("to").to_string();
                self.page_messages(&to)
            }
            "/communities" => self.page_groups(),
            "/notifications" => self.page_notifications(),
            "/search" => self.page_search(),
            "/faq" => self.page_faq(),
            "/downloads" => self.page_downloads(),
            "/rules" => self.page_rules(),
            "/about" => self.page_about(),
            "/account" => {
                let register = loc.get("register") == "1";
                self.page_account(register)
            }
            other => {
                let p = other.to_string();
                self.page_not_found(&p)
            }
        }
    }

    fn site_header(&mut self) -> i32 {
        let pad = 14;
        let lang = self.lang.clone();
        let w1 = self.app.measure_text("TRILO", 26, true);
        self.text(pad, 8, 160, 34, "TRILO", 26, self.th.brand_green, true, DT_LEFT | DT_SINGLELINE | DT_VCENTER);
        self.text(pad + w1, 8, 160, 34, "RA", 26, self.th.brand_pink, true, DT_LEFT | DT_SINGLELINE | DT_VCENTER);

        let me = self.app.state.me().cloned();
        let mut rx = self.vw - pad;
        let col = self.th.link;
        if let Some(me) = me {
            let so = t(&lang, "common.signout");
            let w_so = self.app.measure_text(&so, 11, true);
            rx -= w_so;
            self.link_color(rx, 18, &so, "act:logout", 11, true, col);
            rx -= 14;
            let name = truncate(&format!("{} (@{})", display_name(&me), vs(&me, "username")), 26);
            let w_n = self.app.measure_text(&name, 11, true);
            rx -= w_n;
            let action = format!("nav:#/profile/{}", vs(&me, "username"));
            self.link_color(rx, 18, &name, &action, 11, true, col);
        } else {
            let ca = t(&lang, "common.register");
            let w_ca = self.app.measure_text(&ca, 11, true);
            rx -= w_ca;
            self.link_color(rx, 18, &ca, "nav:#/account?register=1", 11, true, col);
            rx -= 14;
            let si = t(&lang, "common.signin");
            let w_si = self.app.measure_text(&si, 11, true);
            rx -= w_si;
            self.link_color(rx, 18, &si, "nav:#/account", 11, true, col);
        }

        let items = [
            ("nav.home", "#/"),
            ("nav.video", "#/video"),
            ("nav.music", "#/music"),
            ("nav.images", "#/images"),
            ("nav.members", "#/members"),
            ("nav.groups", "#/communities"),
            ("nav.messages", "#/messages"),
            ("nav.notifications", "#/notifications"),
        ];
        let cur = self.app.active_tab().route.clone();
        let mut x = pad;
        for (key, route) in items {
            let label = t(&lang, key);
            let w = self.app.measure_text(&label, 12, false) + 16;
            if x + w > self.vw - pad - 4 {
                break;
            }
            let active = cur == route;
            self.nav_link(x, 52, &label, &format!("nav:{}", route), 12, active);
            x += w;
        }
        self.fill(pad, 76, self.vw - 2 * pad, 1, self.th.panel_border);
        88
    }

    fn post_card(&mut self, x: i32, y: i32, w: i32, p: &Value) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let u = st.user_by_id(vs(p, "user_id")).or_else(|| st.user_by_id(vs(p, "userId"))).cloned();
        let (name, uname, color) = match &u {
            Some(u) => (
                display_name(u),
                vs(u, "username").to_string(),
                parse_hex_color(vs(u, "color"), self.th.accent),
            ),
            None => ("Unknown".to_string(), "unknown".to_string(), self.th.accent),
        };
        let body = text_pick(p.get("text"), &lang);
        let text_x = x + 66;
        let text_w = w - 82;
        let body_h = self.app.measure_wrapped(self.hdc, &body, 13, false, text_w);
        let card_h = 50 + body_h + 16;
        self.panel(x, y, w, card_h);
        self.circle(x + 14, y + 14, 40, color);
        self.text(x + 14, y + 24, 40, 24, &initial_of(&name), 16, rgb(255, 255, 255), true, DT_CENTER | DT_SINGLELINE);
        if u.is_some() {
            self.link(text_x, y + 9, &name, &format!("nav:#/profile/{}", uname), 13, true);
        } else {
            self.text(text_x, y + 9, text_w, 20, &name, 13, self.th.heading, true, DT_LEFT | DT_SINGLELINE);
        }
        let nw = self.app.measure_text(&name, 13, true);
        let meta = format!("@{} · {}", uname, format_date(vs(p, "createdAt")));
        let muted = self.th.muted;
        self.text(
            text_x + nw + 8,
            y + 11,
            text_w - nw - 8,
            17,
            &meta,
            11,
            muted,
            false,
            DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS,
        );
        let likes = vstrs(p, "likes");
        let liked = has_id(&likes, &st.current_user);
        let (label, col) = if liked {
            (format!("{} ({})", t(&lang, "common.unlike"), likes.len()), self.th.brand_pink)
        } else {
            (format!("{} ({})", t(&lang, "common.like"), likes.len()), self.th.link)
        };
        let lw = self.app.measure_text(&label, 11, true);
        let action = format!("act:like_post:{}", vs(p, "id"));
        self.link_color(x + w - 12 - lw, y + 10, &label, &action, 11, true, col);
        self.text_wrap(text_x, y + 42, text_w, &body, 13, self.th.text, false);
        card_h + 10
    }

    fn media_row(&mut self, x: i32, y: i32, w: i32, m: &Value) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        self.panel(x, y, w, 86);
        let mtype = vs(m, "type").to_string();
        let box_col = match mtype.as_str() {
            "music" => rgb(123, 63, 168),
            "image" => rgb(31, 137, 108),
            _ => self.th.accent,
        };
        self.fill(x + 12, y + 12, 104, 62, box_col);
        self.fill(x + 12, y + 12, 104, 2, {
            let c = box_col;
            rgb(
                ((c & 0xff) as i32 + 50).min(255),
                (((c >> 8) & 0xff) as i32 + 50).min(255),
                (((c >> 16) & 0xff) as i32 + 50).min(255),
            )
        });
        let type_label = t(&lang, &format!("media.type.{}", mtype));
        self.text(x + 12, y + 34, 104, 18, &type_label, 11, rgb(255, 255, 255), true, DT_CENTER | DT_SINGLELINE);
        let action = format!("nav:#/media/{}", vs(m, "id"));
        self.add_region(x + 12, y + 12, 104, 62, &action);

        let tx = x + 128;
        let tw = w - 140;
        let title = truncate(&text_pick(m.get("title"), &lang), 90);
        let hcol = self.th.heading;
        self.link_color(tx, y + 9, &title, &action, 14, true, hcol);
        let mut meta = String::new();
        if let Some(u) = st.user_by_id(vs(m, "userId")) {
            meta.push_str(&format!("@{} · ", vs(u, "username")));
        }
        if !vs(m, "category").is_empty() {
            meta.push_str(&format!("{} · ", vs(m, "category")));
        }
        meta.push_str(&format!(
            "{} {} · {} {}",
            vnum(m, "views"),
            t(&lang, "common.views"),
            vstrs(m, "likes").len(),
            t(&lang, "common.likes")
        ));
        let muted = self.th.muted;
        self.text(tx, y + 31, tw, 16, &meta, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        let desc = truncate(&text_pick(m.get("description"), &lang), 130);
        let desc = if desc.is_empty() { " ".to_string() } else { desc };
        let tcol = self.th.text;
        self.text(tx, y + 49, tw, 16, &desc, 11, tcol, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        self.text(tx, y + 66, tw, 14, &format_date(vs(m, "createdAt")), 10, muted, false, DT_LEFT | DT_SINGLELINE);
        86 + 8
    }

    fn member_row(&mut self, x: i32, y: i32, w: i32, u: &Value, show_follow: bool) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        self.panel(x, y, w, 74);
        self.avatar(x + 14, y + 16, 42, Some(u));
        let nx = x + 68;
        let name = display_name(u);
        let name_w = self.app.measure_text(&name, 13, true);
        self.link(nx, y + 11, &name, &format!("nav:#/profile/{}", vs(u, "username")), 13, true);
        let mut meta = format!("@{}", vs(u, "username"));
        if !vs(u, "tagline").is_empty() {
            meta.push_str(&format!(" · {}", vs(u, "tagline")));
        }
        let reserve = 190;
        let muted = self.th.muted;
        self.text(nx + name_w + 8, y + 13, w - 68 - name_w - 8 - reserve, 16, &meta, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        let followers = vstrs(u, "followers");
        let following = vstrs(u, "following");
        let sub = format!(
            "{} {} · {} {}",
            followers.len(),
            t(&lang, "common.followers"),
            following.len(),
            t(&lang, "common.following")
        );
        self.text(nx, y + 31, w - reserve, 16, &sub, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        let mut bio = truncate(&text_pick(u.get("bio"), &lang), 100);
        if bio.is_empty() {
            bio = t(&lang, "profile.bio");
        }
        let tcol = self.th.text;
        self.text(nx, y + 49, w - 68 - reserve, 16, &bio, 11, tcol, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        if show_follow && !st.current_user.is_empty() && st.current_user != vs(u, "id") {
            let is_following = has_id(&followers, &st.current_user);
            let (label, action) = if is_following {
                (
                    t(&lang, "common.unfollow"),
                    format!("act:unfollow:{}", vs(u, "username")),
                )
            } else {
                (t(&lang, "common.follow"), format!("act:follow:{}", vs(u, "username")))
            };
            self.button(x + w - 112, y + 24, 100, 26, &label, &action, !is_following);
        } else {
            let label = t(&lang, "members.view");
            let lw = self.app.measure_text(&label, 11, false);
            let action = format!("nav:#/profile/{}", vs(u, "username"));
            self.link(x + w - 12 - lw, y + 28, &label, &action, 11, false);
        }
        74 + 8
    }

    fn empty_panel(&mut self, x: i32, y: i32, w: i32, text: &str) -> i32 {
        self.panel(x, y, w, 56);
        let muted = self.th.muted;
        self.text(x + 14, y + 19, w - 28, 20, text, 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        56 + 10
    }

    // -----------------------------------------------------------------------
    // Home
    // -----------------------------------------------------------------------

    fn page_home(&mut self) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let top = self.site_header();
        let pad = 14;
        let width = self.vw - 2 * pad;
        let has_side = width >= 780;
        let sidebar = 250;
        let main_w = if has_side { width - sidebar - 14 } else { width };
        let x = pad;
        let mut y = top;
        let me = st.me().cloned();

        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        self.text(x, y, main_w, 28, &t(&lang, "home.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(x, y, main_w, 18, &t(&lang, "home.sub"), 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 28;

        if me.is_some() {
            self.panel(x, y, main_w, 94);
            self.text(x + 12, y + 8, main_w - 24, 18, &t(&lang, "home.composer"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
            self.input(ID_POST_EDIT, x + 12, y + 32, main_w - 12 - 12 - 84 - 8, 24);
            self.button(x + main_w - 12 - 84, y + 30, 84, 28, &t(&lang, "common.post"), "act:post", true);
            self.text(x + 12, y + 66, main_w - 24, 16, &t(&lang, "home.composer_ph"), 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            y += 94 + 12;
        } else {
            self.panel(x, y, main_w, 64);
            self.text(x + 12, y + 11, main_w - 24, 18, &t(&lang, "home.guest_post"), 12, tcol, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let si = t(&lang, "common.signin");
            let si_w = self.app.measure_text(&si, 12, true);
            self.link(x + 12, y + 35, &si, "nav:#/account", 12, true);
            self.link(x + 12 + si_w + 20, y + 35, &t(&lang, "common.register"), "nav:#/account?register=1", 12, true);
            y += 64 + 12;
        }

        self.text(x, y, main_w, 22, &t(&lang, "home.feed"), 15, heading, true, DT_LEFT | DT_SINGLELINE);
        self.fill(x, y + 26, main_w, 1, self.th.panel_border);
        y += 36;
        let mut shown = 0;
        for i in 0..st.posts.len() {
            if shown >= 30 {
                break;
            }
            let p = st.posts[i].clone();
            y += self.post_card(x, y, main_w, &p);
            shown += 1;
        }
        if shown == 0 {
            y += self.empty_panel(x, y, main_w, &t(&lang, "home.empty"));
        }
        let mut bottom = y;

        if has_side {
            let sx = pad + main_w + 14;
            let mut sy = top;
            if let Some(me) = &me {
                self.panel(sx, sy, sidebar, 104);
                self.avatar(sx + 12, sy + 14, 44, Some(me));
                let title = tf(&lang, "home.welcome_title", &[&display_name(me)]);
                self.text(sx + 66, sy + 12, sidebar - 74, 20, &title, 13, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
                self.text(sx + 66, sy + 32, sidebar - 74, 16, &format!("@{}", vs(me, "username")), 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
                let profile_label = t(&lang, "nav.profile");
                let pw = self.app.measure_text(&profile_label, 11, true);
                let action = format!("nav:#/profile/{}", vs(me, "username"));
                self.link(sx + 12, sy + 70, &profile_label, &action, 11, true);
                self.link(sx + 12 + pw + 14, sy + 70, &t(&lang, "nav.account"), "nav:#/account", 11, true);
                sy += 104 + 12;
            } else {
                let txt = t(&lang, "home.welcome_guest_text");
                let txt_h = self.app.measure_wrapped(self.hdc, &txt, 11, false, sidebar - 24);
                self.panel(sx, sy, sidebar, 54 + txt_h + 40);
                self.text(sx + 12, sy + 10, sidebar - 24, 18, &t(&lang, "home.welcome_guest"), 13, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
                self.text_wrap(sx + 12, sy + 30, sidebar - 24, &txt, 11, tcol, false);
                self.button(sx + 12, sy + 30 + txt_h + 8, 90, 26, &t(&lang, "common.signin"), "nav:#/account", true);
                self.button(sx + 110, sy + 30 + txt_h + 8, sidebar - 122, 26, &t(&lang, "common.register"), "nav:#/account?register=1", false);
                sy += 54 + txt_h + 40 + 12;
            }
            // Community stats.
            self.panel(sx, sy, sidebar, 102);
            self.text(sx + 12, sy + 9, sidebar - 24, 18, &t(&lang, "common.community"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
            let stats = [
                (t(&lang, "home.stat_members"), st.users.len()),
                (t(&lang, "home.stat_posts"), st.posts.len()),
                (t(&lang, "home.stat_media"), st.media.len()),
            ];
            for (i, (label, n)) in stats.iter().enumerate() {
                let ry = sy + 32 + i as i32 * 22;
                self.text(sx + 12, ry, sidebar - 70, 16, label, 11, muted, false, DT_LEFT | DT_SINGLELINE);
                self.text(sx + sidebar - 68, ry, 56, 16, &n.to_string(), 11, heading, true, DT_RIGHT | DT_SINGLELINE);
                self.fill(sx + 12, ry + 18, sidebar - 24, 1, self.th.panel_border);
            }
            sy += 102 + 12;
            // Browse links.
            let browse = [
                ("nav.video", "#/video"),
                ("nav.music", "#/music"),
                ("nav.images", "#/images"),
                ("nav.members", "#/members"),
                ("nav.groups", "#/communities"),
                ("nav.messages", "#/messages"),
                ("nav.notifications", "#/notifications"),
                ("nav.faq", "#/faq"),
                ("nav.downloads", "#/downloads"),
                ("nav.rules", "#/rules"),
            ];
            let ph = 34 + browse.len() as i32 * 21 + 8;
            self.panel(sx, sy, sidebar, ph);
            self.text(sx + 12, sy + 9, sidebar - 24, 18, &t(&lang, "common.browse"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
            for (i, (key, route)) in browse.iter().enumerate() {
                self.link(sx + 12, sy + 31 + i as i32 * 21, &t(&lang, key), &format!("nav:{}", route), 11, true);
            }
            sy += ph + 12;
            // About.
            let about = t(&lang, "home.about_text");
            let ah = self.app.measure_wrapped(self.hdc, &about, 11, false, sidebar - 24);
            self.panel(sx, sy, sidebar, 34 + ah + 12);
            self.text(sx + 12, sy + 9, sidebar - 24, 18, &t(&lang, "common.about"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
            self.text_wrap(sx + 12, sy + 31, sidebar - 24, &about, 11, tcol, false);
            sy += 34 + ah + 12;
            bottom = bottom.max(sy);
        }
        bottom + 24
    }

    // -----------------------------------------------------------------------
    // Media lists and detail
    // -----------------------------------------------------------------------

    fn page_media_list(&mut self, kind: &str) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let (title_key, _) = section_key_for_media(kind);
        let heading = self.th.heading;
        let muted = self.th.muted;
        self.text(pad, y, w, 28, &t(&lang, title_key), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(pad, y, w, 18, &t(&lang, &format!("{}.sub", title_key)), 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 26;
        let mut shown = 0;
        for m in st.media.iter() {
            if vs(m, "type") != kind {
                continue;
            }
            y += self.media_row(pad, y, w, m);
            shown += 1;
        }
        if shown == 0 {
            y += self.empty_panel(pad, y, w, &t(&lang, &format!("{}.empty", title_key)));
        }
        y + 24
    }

    fn page_media_detail(&mut self, id: &str) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        let Some(m) = st.media_by_id(id).cloned() else {
            let msg = t(&lang, "page.not_found");
            return y + self.empty_panel(pad, y, w, &msg) + 24;
        };
        let mtype = vs(&m, "type").to_string();
        let (title_key, route) = section_key_for_media(&mtype);
        let back = format!("< {}", t(&lang, title_key));
        self.link(pad, y, &back, &format!("nav:{}", route), 11, true);
        y += 24;
        self.text(pad, y, w, 30, &truncate(&text_pick(m.get("title"), &lang), 110), 20, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 32;
        let mut meta_x = pad;
        if let Some(u) = st.user_by_id(vs(&m, "userId")) {
            let label = format!("{} @{}", t(&lang, "common.by"), vs(u, "username"));
            let action = format!("nav:#/profile/{}", vs(u, "username"));
            meta_x += self.link(meta_x, y, &label, &action, 11, true) + 8;
        }
        let mut rest = String::new();
        if !vs(&m, "category").is_empty() {
            rest.push_str(&format!("{} · ", vs(&m, "category")));
        }
        rest.push_str(&format!(
            "{} {} · {}",
            vnum(&m, "views"),
            t(&lang, "common.views"),
            format_date(vs(&m, "createdAt"))
        ));
        self.text(meta_x, y, w - (meta_x - pad), 17, &rest, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 26;

        let mut desc = text_pick(m.get("description"), &lang).trim().to_string();
        if desc.is_empty() {
            desc = "—".into();
        }
        let desc_h = self.app.measure_wrapped(self.hdc, &desc, 13, false, w - 28);
        let panel_h = 34 + desc_h + 10 + 32 + 14;
        self.panel(pad, y, w, panel_h);
        self.text(pad + 14, y + 9, w - 28, 18, &t(&lang, "media.description"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
        self.text_wrap(pad + 14, y + 31, w - 28, &desc, 13, tcol, false);
        let by = y + 31 + desc_h + 10;
        if !vs(&m, "fileUrl").trim().is_empty() {
            let action = format!("ext:{}", vs(&m, "fileUrl"));
            self.button(pad + 14, by, 160, 28, &t(&lang, "common.open"), &action, false);
        } else {
            self.text(pad + 14, by + 6, w - 320, 18, &t(&lang, "media.no_file"), 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        }
        let likes = vstrs(&m, "likes");
        let liked = has_id(&likes, &st.current_user);
        let (like_label, primary) = if liked {
            (format!("{} ({})", t(&lang, "common.unlike"), likes.len()), false)
        } else {
            (format!("{} ({})", t(&lang, "common.like"), likes.len()), true)
        };
        let action = format!("act:like_media:{}", vs(&m, "id"));
        self.button(pad + w - 14 - 140, by, 140, 28, &like_label, &action, primary);
        y += panel_h + 16;

        let comments: Vec<Value> = st
            .comments
            .iter()
            .filter(|c| vs(c, "mediaId") == vs(&m, "id"))
            .cloned()
            .collect();
        self.text(
            pad,
            y,
            w,
            22,
            &format!("{} ({})", t(&lang, "media.comments"), comments.len()),
            15,
            heading,
            true,
            DT_LEFT | DT_SINGLELINE,
        );
        self.fill(pad, y + 26, w, 1, self.th.panel_border);
        y += 36;
        if !st.current_user.is_empty() {
            self.input(ID_COMMENT_EDIT, pad, y, w - 110, 24);
            let action = format!("act:comment:{}", vs(&m, "id"));
            self.button(pad + w - 102, y - 2, 102, 28, &t(&lang, "common.send"), &action, true);
            y += 38;
        } else {
            self.text(pad, y + 4, w - 110, 18, &t(&lang, "media.guest_comment"), 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let lw = self.app.measure_text(&t(&lang, "common.signin"), 11, true);
            self.link(pad + w - 10 - lw, y + 4, &t(&lang, "common.signin"), "nav:#/account", 11, true);
            y += 34;
        }
        if comments.is_empty() {
            self.text(pad, y, w, 18, &t(&lang, "media.no_comments"), 11, muted, false, DT_LEFT | DT_SINGLELINE);
            y += 28;
        }
        for cm in &comments {
            let cu = st.user_by_id(vs(cm, "userId"));
            let name = cu.map(display_name).unwrap_or_else(|| "Unknown".into());
            let body = text_pick(cm.get("text"), &lang);
            let body_h = self.app.measure_wrapped(self.hdc, &body, 12, false, w - 70);
            self.avatar(pad, y, 28, cu);
            let nw = self.app.measure_text(&name, 12, true);
            if let Some(cu) = cu {
                let action = format!("nav:#/profile/{}", vs(cu, "username"));
                self.link(pad + 38, y + 1, &name, &action, 12, true);
            } else {
                self.text(pad + 38, y + 1, nw, 18, &name, 12, heading, true, DT_LEFT | DT_SINGLELINE);
            }
            self.text(
                pad + 38 + nw + 8,
                y + 3,
                w - 70 - nw - 8,
                16,
                &format!("· {}", format_date(vs(cm, "createdAt"))),
                10,
                muted,
                false,
                DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS,
            );
            self.text_wrap(pad + 38, y + 20, w - 70, &body, 12, tcol, false);
            y += 20 + body_h + 10;
            self.fill(pad, y - 6, w, 1, self.th.panel_border);
        }
        y + 24
    }

    // -----------------------------------------------------------------------
    // Members and profile
    // -----------------------------------------------------------------------

    fn page_members(&mut self) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        self.text(pad, y, w, 28, &t(&lang, "members.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(pad, y, w, 18, &t(&lang, "members.sub"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
        y += 26;
        if st.users.is_empty() {
            y += self.empty_panel(pad, y, w, &t(&lang, "members.empty"));
        }
        for u in st.users.clone() {
            y += self.member_row(pad, y, w, &u, true);
        }
        y + 24
    }

    fn page_profile(&mut self, username: &str) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        let back = format!("< {}", t(&lang, "common.back_members"));
        self.link(pad, y, &back, "nav:#/members", 11, true);
        y += 24;
        let Some(u) = st.user_by_username(username).cloned() else {
            let msg = t(&lang, "profile.not_found");
            return y + self.empty_panel(pad, y, w, &msg) + 24;
        };
        let color = parse_hex_color(vs(&u, "color"), self.th.accent);
        let mut bio = text_pick(u.get("bio"), &lang).trim().to_string();
        if bio.is_empty() {
            bio = t(&lang, "profile.bio");
        }
        let nx = pad + 92;
        let text_w = w - 106;
        let bio_h = self.app.measure_wrapped(self.hdc, &bio, 12, false, text_w);
        let card_h = 62 + bio_h + 8 + 18 + 18;
        self.panel(pad, y, w, card_h);
        self.fill(pad + 1, y + 1, w - 2, 5, color);
        self.avatar(pad + 14, y + 18, 64, Some(&u));
        let name = display_name(&u);
        let name_w = self.app.measure_text(&name, 18, true);
        self.text(nx, y + 14, text_w, 26, &name, 18, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        let mut badge_x = nx + name_w + 10;
        if u.get("vip").and_then(Value::as_bool).unwrap_or(false) {
            self.fill(badge_x, y + 19, 34, 16, self.th.brand_pink);
            self.text(badge_x, y + 20, 34, 14, "VIP", 10, rgb(255, 255, 255), true, DT_CENTER | DT_SINGLELINE);
            badge_x += 40;
        }
        if u.get("verified").and_then(Value::as_bool).unwrap_or(false) {
            self.fill(badge_x, y + 19, 58, 16, self.th.accent);
            self.text(badge_x, y + 20, 58, 14, "VERIFIED", 9, rgb(255, 255, 255), true, DT_CENTER | DT_SINGLELINE);
        }
        let mut handle = format!("@{}", vs(&u, "username"));
        if !vs(&u, "tagline").is_empty() {
            handle.push_str(&format!(" · {}", vs(&u, "tagline")));
        }
        self.text(nx, y + 42, text_w, 18, &truncate(&handle, 90), 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        self.text_wrap(nx, y + 64, text_w, &bio, 12, tcol, false);
        let posts_count = st.posts.iter().filter(|p| vs(p, "userId") == vs(&u, "id")).count();
        let mut meta = String::new();
        if !vs(&u, "location").is_empty() {
            meta.push_str(&format!("{} · ", vs(&u, "location")));
        }
        meta.push_str(&format!(
            "{} {} · {} {} · {} {} · {} {}",
            t(&lang, "profile.member_since"),
            vs(&u, "joined"),
            posts_count,
            t(&lang, "common.posts"),
            vstrs(&u, "followers").len(),
            t(&lang, "common.followers"),
            vstrs(&u, "following").len(),
            t(&lang, "common.following")
        ));
        self.text(nx, y + 66 + bio_h + 6, text_w, 18, &meta, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += card_h + 12;

        let me = st.me().cloned();
        let followers = vstrs(&u, "followers");
        if let Some(me) = &me {
            if vs(me, "id") != vs(&u, "id") {
                let is_following = has_id(&followers, &st.current_user);
                let (label, action) = if is_following {
                    (
                        t(&lang, "common.unfollow"),
                        format!("act:unfollow:{}", vs(&u, "username")),
                    )
                } else {
                    (t(&lang, "common.follow"), format!("act:follow:{}", vs(&u, "username")))
                };
                self.button(pad, y, 110, 28, &label, &action, !is_following);
                let msg_action = format!("nav:#/messages?to={}", encode(vs(&u, "username")));
                self.button(pad + 118, y, 130, 28, &t(&lang, "profile.send_message"), &msg_action, true);
            } else {
                self.text(pad, y + 6, 300, 18, &t(&lang, "profile.self"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
            }
        } else {
            let si = t(&lang, "common.signin");
            let si_w = self.app.measure_text(&si, 11, true);
            self.link(pad, y + 6, &si, "nav:#/account", 11, true);
            self.text(
                pad + si_w + 8,
                y + 6,
                260,
                18,
                &format!("· {}", t(&lang, "home.guest_post")),
                11,
                muted,
                false,
                DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS,
            );
        }
        y += 44;

        self.text(pad, y, w, 22, &t(&lang, "common.posts"), 15, heading, true, DT_LEFT | DT_SINGLELINE);
        self.fill(pad, y + 26, w, 1, self.th.panel_border);
        y += 36;
        let mut shown = 0;
        for p in st.posts.iter().filter(|p| vs(p, "userId") == vs(&u, "id")) {
            let p = p.clone();
            y += self.post_card(pad, y, w, &p);
            shown += 1;
        }
        if shown == 0 {
            self.text(pad, y, w, 18, &t(&lang, "profile.no_posts"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
            y += 28;
        }
        y + 24
    }

    // -----------------------------------------------------------------------
    // Messages
    // -----------------------------------------------------------------------

    fn page_messages(&mut self, to: &str) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "messages.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(pad, y, w, 18, &t(&lang, "messages.sub"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
        y += 28;
        let Some(me) = st.me().cloned() else {
            self.panel(pad, y, w, 86);
            self.text(pad + 14, y + 14, w - 28, 20, &t(&lang, "messages.guest"), 12, tcol, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            self.button(pad + 14, y + 44, 110, 28, &t(&lang, "common.signin"), "nav:#/account", true);
            return y + 86 + 24;
        };
        let me_id = vs(&me, "id").to_string();

        // Conversation list: users in state order with at least one message.
        let mut convs: Vec<(Value, usize)> = Vec::new();
        for u in &st.users {
            let uid = vs(u, "id");
            let mut count = 0usize;
            let mut unread = 0usize;
            for m in &st.messages {
                let from = vs(m, "from");
                let mto = vs(m, "to");
                if from == me_id && mto == uid {
                    count += 1;
                } else if from == uid && mto == me_id {
                    count += 1;
                    if !m.get("read").and_then(Value::as_bool).unwrap_or(false) {
                        unread += 1;
                    }
                }
            }
            if count > 0 {
                convs.push((u.clone(), unread));
            }
        }
        let left_w = if w < 720 { 180 } else { 220 };
        let right_x = pad + left_w + 12;
        let right_w = w - left_w - 12;
        let other = st.user_by_username(to).cloned();

        self.text(pad, y, left_w, 18, &t(&lang, "messages.conversations"), 12, heading, true, DT_LEFT | DT_SINGLELINE);
        let mut ly = y + 24;
        if convs.is_empty() {
            let empty = t(&lang, "messages.empty");
            self.text(pad, ly, left_w, 34, &empty, 11, muted, false, DT_LEFT | DT_WORDBREAK);
            ly += 44;
        }
        for (u, unread) in &convs {
            let active = other.as_ref().map(|o| vs(o, "id") == vs(u, "id")).unwrap_or(false);
            if active {
                self.fill(pad, ly, left_w, 46, self.th.tab_idle);
                self.border(pad, ly, left_w, 46, self.th.panel_border);
            } else {
                self.panel(pad, ly, left_w, 46);
            }
            self.avatar(pad + 8, ly + 8, 30, Some(u));
            self.text(pad + 46, ly + 6, left_w - 54, 16, &truncate(&display_name(u), 22), 12, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let sub = if *unread > 0 {
                format!("{} {}", unread, t(&lang, "messages.unread"))
            } else {
                format!("@{}", vs(u, "username"))
            };
            self.text(pad + 46, ly + 24, left_w - 54, 15, &sub, 10, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let action = format!("nav:#/messages?to={}", encode(vs(u, "username")));
            self.add_region(pad, ly, left_w, 46, &action);
            ly += 50;
        }

        let mut ry = y;
        if to.is_empty() {
            self.panel(right_x, ry, right_w, 60);
            self.text(right_x + 14, ry + 20, right_w - 28, 20, &t(&lang, "messages.pick"), 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            ry += 70;
        } else {
            let title = match &other {
                Some(o) => tf(&lang, "messages.with", &[&display_name(o)]),
                None => tf(&lang, "messages.with", &[&format!("@{}", to)]),
            };
            self.text(right_x, ry, right_w - 140, 22, &title, 15, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let mut unread = 0usize;
            if let Some(o) = &other {
                for m in &st.messages {
                    if vs(m, "from") == vs(o, "id")
                        && vs(m, "to") == me_id
                        && !m.get("read").and_then(Value::as_bool).unwrap_or(false)
                    {
                        unread += 1;
                    }
                }
            }
            if unread > 0 {
                let action = format!("act:mark_read:{}", to);
                self.button(right_x + right_w - 130, ry - 2, 130, 26, &t(&lang, "common.mark_read"), &action, false);
            }
            ry += 30;
            self.text(right_x, ry, right_w, 16, &t(&lang, "messages.recipient"), 11, muted, false, DT_LEFT | DT_SINGLELINE);
            ry += 18;
            self.input(ID_MSG_TO, right_x, ry, 150, 24);
            self.input(ID_MSG_TEXT, right_x + 160, ry, right_w - 160 - 96 - 8, 24);
            self.button(right_x + right_w - 92, ry - 2, 92, 28, &t(&lang, "common.send"), "act:message", true);
            ry += 38;
            match &other {
                None => {
                    let msg = t(&lang, "profile.not_found");
                    self.text(right_x, ry, right_w, 18, &msg, 12, muted, false, DT_LEFT | DT_SINGLELINE);
                    ry += 28;
                }
                Some(o) => {
                    let other_id = vs(o, "id");
                    let mut shown = 0;
                    for m in &st.messages {
                        let from = vs(m, "from");
                        let mto = vs(m, "to");
                        let from_me = from == me_id;
                        let from_other = from == other_id;
                        if !((from_me && mto == other_id) || (from_other && mto == me_id)) {
                            continue;
                        }
                        let body = text_pick(m.get("text"), &lang);
                        let body_h = self.app.measure_wrapped(self.hdc, &body, 12, false, right_w - 28);
                        let h = 26 + body_h + 12;
                        self.panel(right_x, ry, right_w, h);
                        let who = if from_me {
                            t(&lang, "messages.you")
                        } else {
                            display_name(o)
                        };
                        self.text(
                            right_x + 12,
                            ry + 6,
                            right_w - 24,
                            15,
                            &format!("{}  ·  {}", who, format_date(vs(m, "createdAt"))),
                            10,
                            muted,
                            true,
                            DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS,
                        );
                        self.text_wrap(right_x + 12, ry + 22, right_w - 24, &body, 12, tcol, false);
                        ry += h + 6;
                        shown += 1;
                    }
                    if shown == 0 {
                        self.text(right_x, ry + 4, right_w, 18, &t(&lang, "messages.none_with"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
                        ry += 30;
                    }
                }
            }
        }
        ly.max(ry) + 24
    }

    // -----------------------------------------------------------------------
    // Communities, notifications, search
    // -----------------------------------------------------------------------

    fn page_groups(&mut self) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "groups.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(pad, y, w, 18, &t(&lang, "groups.sub"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
        y += 26;
        if st.groups.is_empty() {
            y += self.empty_panel(pad, y, w, &t(&lang, "groups.empty"));
        }
        for g in st.groups.clone() {
            self.panel(pad, y, w, 86);
            let mut desc = truncate(&text_pick(g.get("description"), &lang), 120);
            if desc.is_empty() {
                desc = " ".into();
            }
            self.text(pad + 14, y + 10, w - 160, 20, &truncate(&text_pick(g.get("name"), &lang), 60), 14, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            self.text(pad + 14, y + 32, w - 160, 16, &desc, 11, tcol, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let members = vstrs(&g, "members");
            let count = vnum(&g, "memberCount").max(members.len() as i64);
            let cat = text_pick(g.get("category"), &lang);
            let meta = if cat.is_empty() {
                format!("{} {}", count, t(&lang, "common.members"))
            } else {
                format!("{} · {} {}", cat, count, t(&lang, "common.members"))
            };
            self.text(pad + 14, y + 56, w - 160, 16, &meta, 11, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            if !st.current_user.is_empty() {
                let joined = has_id(&members, &st.current_user);
                let (label, action) = if joined {
                    (t(&lang, "common.leave"), format!("act:leave:{}", vs(&g, "id")))
                } else {
                    (t(&lang, "common.join"), format!("act:join:{}", vs(&g, "id")))
                };
                self.button(pad + w - 122, y + 28, 108, 28, &label, &action, !joined);
            } else {
                let label = t(&lang, "common.signin");
                let lw = self.app.measure_text(&label, 11, false);
                self.link(pad + w - 14 - lw, y + 34, &label, "nav:#/account", 11, false);
            }
            y += 86 + 8;
        }
        y + 24
    }

    fn page_notifications(&mut self) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "notifications.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 30;
        if st.me().is_none() {
            self.panel(pad, y, w, 70);
            self.text(pad + 14, y + 13, w - 28, 20, &t(&lang, "notifications.guest"), 12, tcol, false, DT_LEFT | DT_SINGLELINE);
            self.link(pad + 14, y + 38, &t(&lang, "common.signin"), "nav:#/account", 12, true);
            return y + 70 + 24;
        }
        let unread = st
            .notifications
            .iter()
            .filter(|n| !n.get("read").and_then(Value::as_bool).unwrap_or(false))
            .count();
        if unread > 0 {
            self.button(pad + w - 180, y - 6, 180, 26, &t(&lang, "common.mark_all"), "act:mark_all", false);
        }
        if st.notifications.is_empty() {
            y += self.empty_panel(pad, y, w, &t(&lang, "notifications.empty"));
        }
        for n in st.notifications.clone() {
            let body = text_pick(n.get("text"), &lang);
            let body_h = self.app.measure_wrapped(self.hdc, &body, 12, false, w - 100);
            let h = 32 + body_h + 12;
            self.panel(pad, y, w, h);
            let is_unread = !n.get("read").and_then(Value::as_bool).unwrap_or(false);
            if is_unread {
                self.fill(pad + 8, y + 14, 6, 6, self.th.brand_pink);
            }
            self.text(pad + 18, y + 10, 24, 18, "•", 13, heading, true, DT_LEFT | DT_SINGLELINE);
            self.text_wrap(pad + 42, y + 9, w - 100, &body, 12, tcol, is_unread);
            self.text(pad + 42, y + h - 20, w - 160, 14, &format_date(vs(&n, "createdAt")), 10, muted, false, DT_LEFT | DT_SINGLELINE);
            let href = vs(&n, "href");
            if !href.is_empty() {
                let (kind, value) = normalize_address(href);
                let action = match kind.as_str() {
                    "route" => format!("nav:{}", value),
                    "url" => format!("ext:{}", value),
                    _ => String::new(),
                };
                if !action.is_empty() {
                    let label = t(&lang, "common.open");
                    let lw = self.app.measure_text(&label, 11, false);
                    self.link(pad + w - 14 - lw, y + h - 22, &label, &action, 11, false);
                }
            }
            y += h + 8;
        }
        y + 24
    }

    fn page_search(&mut self) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let q = self.app.search_query.trim().to_string();
        if q.is_empty() {
            self.text(pad, y, w, 28, &t(&lang, "search.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 34;
            y += self.empty_panel(pad, y, w, &t(&lang, "search.hint"));
            return y + 24;
        }
        self.text(pad, y, w, 28, &truncate(&tf(&lang, "search.results", &[&q]), 80), 20, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 34;
        let (users, posts, media) = search_state(&st, &q);
        if users.is_empty() && posts.is_empty() && media.is_empty() {
            y += self.empty_panel(pad, y, w, &t(&lang, "search.empty"));
            return y + 24;
        }
        if !users.is_empty() {
            self.text(pad, y, w, 20, &t(&lang, "search.people"), 14, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 28;
            for u in &users {
                y += self.member_row(pad, y, w, u, true);
            }
            y += 8;
        }
        if !media.is_empty() {
            self.text(pad, y, w, 20, &t(&lang, "search.media"), 14, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 28;
            for m in &media {
                y += self.media_row(pad, y, w, m);
            }
            y += 8;
        }
        if !posts.is_empty() {
            self.text(pad, y, w, 20, &t(&lang, "search.posts"), 14, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 28;
            for p in &posts {
                y += self.post_card(pad, y, w, p);
            }
        }
        y + 24
    }

    // -----------------------------------------------------------------------
    // Static pages
    // -----------------------------------------------------------------------

    fn page_faq(&mut self) -> i32 {
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "faq.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 36;
        for (q, a) in faq_entries(&lang) {
            self.text(pad, y, w, 20, q, 13, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 22;
            y += self.text_wrap(pad, y, w, a, 12, tcol, false) + 16;
        }
        y + 24
    }

    fn page_downloads(&mut self) -> i32 {
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "downloads.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 28;
        self.text(pad, y, w, 18, &t(&lang, "downloads.sub"), 12, muted, false, DT_LEFT | DT_SINGLELINE);
        y += 22;
        let note = t(&lang, "downloads.note");
        y += self.text_wrap(pad, y, w, &note, 12, tcol, false) + 16;
        for (key, file) in downloads() {
            self.panel(pad, y, w, 66);
            self.text(pad + 14, y + 10, w - 160, 20, &t(&lang, key), 13, heading, true, DT_LEFT | DT_SINGLELINE);
            self.text(pad + 14, y + 34, w - 160, 16, file, 11, muted, false, DT_LEFT | DT_SINGLELINE);
            let action = format!("ext:{}{}", crate::api::DOWNLOAD_BASE, file);
            self.button(pad + w - 124, y + 19, 110, 28, &t(&lang, "common.download"), &action, true);
            y += 66 + 8;
        }
        y += 8;
        let action = format!("ext:{}#/downloads", crate::api::SITE_URL);
        self.button(pad, y, 240, 30, &t(&lang, "downloads.page"), &action, false);
        y + 30 + 24
    }

    fn page_rules(&mut self) -> i32 {
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "rules.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 36;
        for (i, r) in rules(&lang).iter().enumerate() {
            let line = format!("{}. {}", i + 1, r);
            y += self.text_wrap(pad, y, w, &line, 12, tcol, false) + 10;
        }
        y + 24
    }

    fn page_about(&mut self) -> i32 {
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let tcol = self.th.text;
        self.text(pad, y, w, 28, &t(&lang, "about.title"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 36;
        let lines = [
            tf(&lang, "about.rust", &[crate::api::APP_VERSION]),
            t(&lang, "about.backend"),
            t(&lang, "about.note"),
        ];
        for l in lines {
            y += self.text_wrap(pad, y, w, &l, 12, tcol, false) + 12;
        }
        let action = format!("ext:{}", crate::api::SITE_URL);
        self.button(pad, y, 220, 30, &t(&lang, "menu.site"), &action, false);
        y + 30 + 24
    }

    fn page_account(&mut self, register: bool) -> i32 {
        let st = self.st();
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        if let Some(me) = st.me().cloned() {
            self.text(pad, y, w, 28, &t(&lang, "nav.account"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
            y += 36;
            self.panel(pad, y, w, 128);
            self.avatar(pad + 14, y + 16, 52, Some(&me));
            self.text(pad + 80, y + 18, w - 96, 22, &display_name(&me), 15, heading, true, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let signed = tf(&lang, "account.signed_in", &[&display_name(&me), vs(&me, "username")]);
            self.text(pad + 80, y + 42, w - 96, 18, &signed, 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
            let profile_action = format!("nav:#/profile/{}", vs(&me, "username"));
            self.button(pad + 80, y + 78, 150, 28, &t(&lang, "account.view_profile"), &profile_action, false);
            self.button(pad + 238, y + 78, 120, 28, &t(&lang, "nav.notifications"), "nav:#/notifications", false);
            self.button(pad + 366, y + 78, 104, 28, &t(&lang, "common.signout"), "act:logout", true);
            return y + 128 + 24;
        }
        let form_w = 420.min(w - 20);
        let fx = pad + (w - form_w) / 2;
        let title_key = if register { "account.register" } else { "account.signin" };
        self.text(fx, y + 6, form_w, 30, &t(&lang, title_key), 18, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 44;
        if !register {
            self.text(fx, y, form_w, 16, &t(&lang, "account.identifier"), 11, muted, false, DT_LEFT | DT_SINGLELINE);
            self.input(ID_LOGIN_ID, fx, y + 18, form_w, 24);
            y += 52;
            self.text(fx, y, form_w, 16, &t(&lang, "account.password"), 11, muted, false, DT_LEFT | DT_SINGLELINE);
            self.input(ID_LOGIN_PASS, fx, y + 18, form_w, 24);
            y += 52;
            self.button(fx, y + 2, form_w, 30, &t(&lang, "common.signin"), "act:signin", true);
            y += 46;
            self.link(fx, y, &t(&lang, "account.no_account"), "nav:#/account?register=1", 12, true);
            y += 24;
        } else {
            for (label_key, id) in [
                ("account.username", ID_REG_USER),
                ("account.name", ID_REG_NAME),
                ("account.email", ID_REG_EMAIL),
                ("account.password", ID_REG_PASS),
                ("account.confirm", ID_REG_CONFIRM),
            ] {
                self.text(fx, y, form_w, 16, &t(&lang, label_key), 11, muted, false, DT_LEFT | DT_SINGLELINE);
                self.input(id, fx, y + 18, form_w, 24);
                y += 52;
            }
            self.button(fx, y + 2, form_w, 30, &t(&lang, "common.register"), "act:register", true);
            y += 46;
            self.link(fx, y, &t(&lang, "account.have_account"), "nav:#/account", 12, true);
            y += 24;
        }
        y + 24
    }

    fn page_not_found(&mut self, path: &str) -> i32 {
        let lang = self.lang.clone();
        let mut y = self.site_header();
        let pad = 14;
        let w = self.vw - 2 * pad;
        let heading = self.th.heading;
        let muted = self.th.muted;
        self.text(pad, y, w, 28, &t(&lang, "page.not_found"), 20, heading, true, DT_LEFT | DT_SINGLELINE);
        y += 34;
        let msg = format!("{} {}", t(&lang, "page.not_found_text"), path);
        self.text(pad, y, w, 18, &msg, 12, muted, false, DT_LEFT | DT_SINGLELINE | DT_END_ELLIPSIS);
        y += 28;
        self.link(pad, y, &t(&lang, "common.back_home"), "nav:#/", 12, true);
        y + 40
    }
}
