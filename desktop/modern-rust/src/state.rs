// Pure app state, routing, settings and i18n-independent helpers.
// This module has no Win32 dependencies and is unit-tested on the host.
use serde_json::Value;
use std::collections::HashMap;
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct Settings {
    pub lang: String,
    pub theme: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            lang: "en".into(),
            theme: "light".into(),
        }
    }
}

fn settings_path() -> PathBuf {
    let base = std::env::var("APPDATA").unwrap_or_else(|_| {
        std::env::var("HOME").unwrap_or_else(|_| ".".into())
    });
    PathBuf::from(base).join("TRILORA").join("settings.ini")
}

pub fn load_settings() -> Settings {
    let mut s = Settings::default();
    let Ok(data) = std::fs::read_to_string(settings_path()) else {
        return s;
    };
    for line in data.lines() {
        if let Some((k, v)) = line.split_once('=') {
            let v = v.trim().to_string();
            match k.trim() {
                "lang" if v == "ro" || v == "en" => s.lang = v,
                "theme" if v == "light" || v == "dark" || v == "system" => s.theme = v,
                _ => {}
            }
        }
    }
    s
}

pub fn save_settings(s: &Settings) {
    let path = settings_path();
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let _ = std::fs::write(path, format!("lang={}\r\ntheme={}\r\n", s.lang, s.theme));
}

#[derive(Clone, Default, Debug)]
pub struct Loc {
    pub path: String,
    pub query: HashMap<String, String>,
}

fn decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'+' => {
                out.push(b' ');
                i += 1;
            }
            b'%' if i + 2 < bytes.len() => {
                let hex = std::str::from_utf8(&bytes[i + 1..i + 3]).unwrap_or("");
                match u8::from_str_radix(hex, 16) {
                    Ok(b) => {
                        out.push(b);
                        i += 3;
                    }
                    Err(_) => {
                        out.push(bytes[i]);
                        i += 1;
                    }
                }
            }
            b => {
                out.push(b);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).to_string()
}

pub fn encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

pub fn normalize_path(p: &str) -> String {
    let mut p = p.trim().to_string();
    if p.is_empty() || p == "/" {
        return "/".into();
    }
    if !p.starts_with('/') {
        p.insert(0, '/');
    }
    while p.contains("//") {
        p = p.replace("//", "/");
    }
    let trimmed = p.trim_end_matches('/').to_string();
    if trimmed.is_empty() {
        "/".into()
    } else {
        trimmed
    }
}

impl Loc {
    pub fn parse(route: &str) -> Loc {
        let r = route.trim().trim_start_matches('#');
        let (path, query_str) = match r.split_once('?') {
            Some((p, q)) => (p, q),
            None => (r, ""),
        };
        let mut query = HashMap::new();
        for pair in query_str.split('&') {
            if pair.is_empty() {
                continue;
            }
            let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
            query.insert(decode(k), decode(v));
        }
        Loc {
            path: normalize_path(path),
            query,
        }
    }

    pub fn get(&self, key: &str) -> &str {
        self.query.get(key).map(String::as_str).unwrap_or("")
    }

    pub fn seg(&self, n: usize) -> &str {
        self.path.trim_matches('/').split('/').nth(n).unwrap_or("")
    }

    pub fn to_route(&self) -> String {
        let mut s = format!("#{}", self.path);
        if !self.query.is_empty() {
            let mut keys: Vec<&String> = self.query.keys().collect();
            keys.sort();
            s.push('?');
            for (i, k) in keys.iter().enumerate() {
                if i > 0 {
                    s.push('&');
                }
                s.push_str(&format!("{}={}", encode(k), encode(&self.query[*k])));
            }
        }
        s
    }
}

/// Converts address-bar input into ("route"|"url"|"search", value).
pub fn normalize_address(input: &str) -> (String, String) {
    let inp = input.trim();
    if inp.is_empty() {
        return ("route".into(), "#/".into());
    }
    let low = inp.to_lowercase();
    if low.starts_with("http://") || low.starts_with("https://") {
        if low.contains("trilora") {
            if let Some(i) = inp.find("#/") {
                return ("route".into(), format!("#{}", &inp[i + 1..]));
            }
        }
        if low.contains("trilora-social") || low.contains("trilora.local") {
            return ("route".into(), "#/".into());
        }
        return ("url".into(), inp.to_string());
    }
    if low.starts_with("trilora://") {
        let rest = &inp["trilora://".len()..];
        if rest.is_empty() || rest == "home" {
            return ("route".into(), "#/".into());
        }
        if rest.starts_with('#') {
            return ("route".into(), rest.to_string());
        }
        return ("route".into(), format!("#/{}", rest.trim_start_matches('/')));
    }
    if inp.starts_with("#/") {
        return ("route".into(), inp.to_string());
    }
    if inp.starts_with('/') {
        return ("route".into(), format!("#{}", inp));
    }
    if inp.contains(' ') || inp.contains('.') {
        return ("search".into(), inp.to_string());
    }
    let k = low.as_str();
    if k == "home" {
        return ("route".into(), "#/".into());
    }
    match k {
        "video" | "music" | "images" | "members" | "messages" | "communities" | "groups" | "faq"
        | "downloads" | "rules" | "notifications" | "account" | "search" => {
            let p = if k == "groups" { "communities" } else { k };
            return ("route".into(), format!("#/{}", p));
        }
        _ => {}
    }
    if k.contains('/') {
        return ("route".into(), format!("#/{}", k));
    }
    ("search".into(), inp.to_string())
}

#[derive(Clone)]
pub struct Tab {
    pub route: String,
    pub history: Vec<String>,
    pub index: usize,
    pub scroll: i32,
}

impl Tab {
    pub fn new(route: &str) -> Tab {
        let route = if route.is_empty() { "#/" } else { route };
        Tab {
            route: route.into(),
            history: vec![route.into()],
            index: 0,
            scroll: 0,
        }
    }

    pub fn go(&mut self, route: &str) {
        let route = if route.is_empty() { "#/" } else { route };
        self.route = route.into();
        if self.index < self.history.len() && self.history[self.index] == route {
            self.scroll = 0;
            return;
        }
        if self.index + 1 < self.history.len() {
            self.history.truncate(self.index + 1);
        }
        self.history.push(route.into());
        if self.history.len() > 60 {
            let drop = self.history.len() - 60;
            self.history.drain(0..drop);
        }
        self.index = self.history.len() - 1;
        self.scroll = 0;
    }

    pub fn back(&mut self) -> bool {
        if self.index == 0 {
            return false;
        }
        self.index -= 1;
        self.route = self.history[self.index].clone();
        self.scroll = 0;
        true
    }

    pub fn forward(&mut self) -> bool {
        if self.index + 1 >= self.history.len() {
            return false;
        }
        self.index += 1;
        self.route = self.history[self.index].clone();
        self.scroll = 0;
        true
    }

    pub fn reload(&mut self) {
        self.scroll = 0;
    }
}

pub const BOOKMARKS: &[(&str, &str)] = &[
    ("bm.home", "#/"),
    ("bm.video", "#/video"),
    ("bm.music", "#/music"),
    ("bm.images", "#/images"),
    ("bm.members", "#/members"),
    ("bm.messages", "#/messages"),
    ("bm.groups", "#/communities"),
    ("bm.faq", "#/faq"),
    ("bm.downloads", "#/downloads"),
    ("bm.rules", "#/rules"),
];

pub fn route_title_key(route: &str) -> &'static str {
    let loc = Loc::parse(route);
    match loc.path.as_str() {
        "/" => "home.title",
        "/video" => "video.title",
        "/music" => "music.title",
        "/images" => "images.title",
        "/members" => "members.title",
        "/messages" => "messages.title",
        "/communities" => "groups.title",
        "/notifications" => "notifications.title",
        "/faq" => "faq.title",
        "/downloads" => "downloads.title",
        "/rules" => "rules.title",
        "/account" => {
            if loc.get("register") == "1" {
                "account.register"
            } else {
                "account.signin"
            }
        }
        "/search" => "search.title",
        "/media" => "media.title",
        "/profile" => "nav.profile",
        "/about" => "about.title",
        _ => "app.title",
    }
}

// ---------------------------------------------------------------------------
// Server state helpers (serde_json::Value based)
// ---------------------------------------------------------------------------

pub fn vs<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(Value::as_str).unwrap_or("")
}

pub fn varr(v: &Value, k: &str) -> Vec<Value> {
    v.get(k).and_then(Value::as_array).cloned().unwrap_or_default()
}

pub fn vstrs(v: &Value, k: &str) -> Vec<String> {
    v.get(k)
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|x| x.as_str().map(String::from))
                .collect()
        })
        .unwrap_or_default()
}

pub fn vnum(v: &Value, k: &str) -> i64 {
    v.get(k).and_then(Value::as_i64).unwrap_or(0)
}

/// Picks the EN/RO text from a jsonb field like {"en": "...", "ro": "..."}.
pub fn text_pick(v: Option<&Value>, lang: &str) -> String {
    match v {
        Some(Value::String(s)) => s.clone(),
        Some(o) => {
            let ro = o.get("ro").and_then(Value::as_str).unwrap_or("").trim();
            let en = o.get("en").and_then(Value::as_str).unwrap_or("").trim();
            if lang == "ro" {
                if !ro.is_empty() {
                    return ro.to_string();
                }
            }
            if !en.is_empty() {
                en.to_string()
            } else {
                ro.to_string()
            }
        }
        _ => String::new(),
    }
}

pub fn display_name(u: &Value) -> String {
    let n = vs(u, "name").trim();
    if n.is_empty() {
        vs(u, "username").to_string()
    } else {
        n.to_string()
    }
}

pub fn initial_of(name: &str) -> String {
    name.trim()
        .chars()
        .next()
        .map(|c| c.to_uppercase().to_string())
        .unwrap_or_else(|| "?".into())
}

pub fn format_date(s: &str) -> String {
    if s.len() >= 16 {
        s[..16].replace('T', " ")
    } else {
        s.to_string()
    }
}

pub fn truncate(s: &str, max: usize) -> String {
    let chars: Vec<char> = s.trim().chars().collect();
    if chars.len() <= max {
        return chars.into_iter().collect();
    }
    if max <= 1 {
        return String::new();
    }
    let mut out: String = chars[..max - 1].iter().collect();
    out.push('…');
    out
}

#[derive(Clone, Default, Debug)]
pub struct State {
    pub users: Vec<Value>,
    pub media: Vec<Value>,
    pub posts: Vec<Value>,
    pub comments: Vec<Value>,
    pub messages: Vec<Value>,
    pub groups: Vec<Value>,
    pub notifications: Vec<Value>,
    pub current_user: String,
}

impl State {
    pub fn from_value(v: &Value) -> State {
        State {
            users: varr(v, "users"),
            media: varr(v, "media"),
            posts: varr(v, "posts"),
            comments: varr(v, "comments"),
            messages: varr(v, "messages"),
            groups: varr(v, "groups"),
            notifications: varr(v, "notifications"),
            current_user: vs(v, "currentUserId").to_string(),
        }
    }

    pub fn user_by_id(&self, id: &str) -> Option<&Value> {
        self.users.iter().find(|u| vs(u, "id") == id)
    }

    pub fn user_by_username(&self, name: &str) -> Option<&Value> {
        let want = name.trim();
        self.users
            .iter()
            .find(|u| vs(u, "username").eq_ignore_ascii_case(want))
    }

    pub fn media_by_id(&self, id: &str) -> Option<&Value> {
        self.media.iter().find(|m| vs(m, "id") == id)
    }

    pub fn me(&self) -> Option<&Value> {
        if self.current_user.is_empty() {
            None
        } else {
            self.user_by_id(&self.current_user)
        }
    }
}

pub fn has_id(ids: &[String], id: &str) -> bool {
    !id.is_empty() && ids.iter().any(|v| v == id)
}

/// Local search over people, posts and media.
pub fn search_state(st: &State, q: &str) -> (Vec<Value>, Vec<Value>, Vec<Value>) {
    let needle = q.trim().to_lowercase();
    if needle.is_empty() {
        return (vec![], vec![], vec![]);
    }
    let users = st
        .users
        .iter()
        .filter(|u| {
            let hay = format!(
                "{} {} {} {} {}",
                vs(u, "username"),
                vs(u, "name"),
                vs(u, "tagline"),
                text_pick(u.get("bio"), "en"),
                vs(u, "location")
            )
            .to_lowercase();
            hay.contains(&needle)
        })
        .cloned()
        .collect();
    let posts = st
        .posts
        .iter()
        .filter(|p| {
            format!(
                "{} {}",
                text_pick(p.get("text"), "en"),
                text_pick(p.get("text"), "ro")
            )
            .to_lowercase()
            .contains(&needle)
        })
        .cloned()
        .collect();
    let media = st
        .media
        .iter()
        .filter(|m| {
            let tags = vstrs(m, "tags").join(" ");
            let hay = format!(
                "{} {} {} {} {} {}",
                text_pick(m.get("title"), "en"),
                text_pick(m.get("title"), "ro"),
                text_pick(m.get("description"), "en"),
                text_pick(m.get("description"), "ro"),
                vs(m, "category"),
                tags
            )
            .to_lowercase();
            hay.contains(&needle)
        })
        .cloned()
        .collect();
    (users, posts, media)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn address_normalization() {
        assert_eq!(normalize_address(""), ("route".into(), "#/".into()));
        assert_eq!(normalize_address("#/video"), ("route".into(), "#/video".into()));
        assert_eq!(normalize_address("home"), ("route".into(), "#/".into()));
        assert_eq!(normalize_address("music"), ("route".into(), "#/music".into()));
        assert_eq!(normalize_address("trilora://messages"), ("route".into(), "#/messages".into()));
        assert_eq!(
            normalize_address("https://ianrex933464.github.io/trilora-social/#/downloads"),
            ("route".into(), "#/downloads".into())
        );
        assert_eq!(
            normalize_address("https://example.com/page"),
            ("url".into(), "https://example.com/page".into())
        );
        assert_eq!(normalize_address("funny cats"), ("search".into(), "funny cats".into()));
    }

    #[test]
    fn loc_and_tab_history() {
        let loc = Loc::parse("#/messages?to=ana");
        assert_eq!(loc.path, "/messages");
        assert_eq!(loc.get("to"), "ana");
        assert_eq!(loc.to_route(), "#/messages?to=ana");
        assert_eq!(Loc::parse("#/media/abc").seg(1), "abc");
        assert_eq!(route_title_key("#/account?register=1"), "account.register");

        let mut tab = Tab::new("#/");
        tab.go("#/video");
        tab.go("#/music");
        assert!(tab.back());
        assert_eq!(tab.route, "#/video");
        assert!(tab.forward());
        assert_eq!(tab.route, "#/music");
        tab.go("#/members");
        assert!(!tab.forward(), "new navigation must drop forward history");
    }

    #[test]
    fn bilingual_pick_and_search() {
        let st = State::from_value(&json!({
            "users": [{"id":"u1","username":"ana","name":"Ana Pop","tagline":"muzică","bio":{"en":"Hello","ro":"Salut"}}],
            "posts": [{"id":"p1","userId":"u1","text":{"en":"Hello world","ro":"Salut lume"}}],
            "media": [{"id":"m1","userId":"u1","type":"video","title":{"en":"Funny cat","ro":"Pisică amuzantă"}}],
            "currentUserId": null
        }));
        assert_eq!(text_pick(st.users[0].get("bio"), "ro"), "Salut");
        assert_eq!(text_pick(st.posts[0].get("text"), "en"), "Hello world");
        let (u, p, _) = search_state(&st, "ANA");
        assert_eq!(u.len(), 1);
        assert_eq!(p.len(), 0);
        let (_, p, _) = search_state(&st, "lume");
        assert_eq!(p.len(), 1);
        let (_, _, m) = search_state(&st, "PISIC");
        assert_eq!(m.len(), 1);
        assert!(st.me().is_none());
        assert_eq!(display_name(&st.users[0]), "Ana Pop");
        assert_eq!(truncate("abcdef", 4), "abc…");
    }
}
