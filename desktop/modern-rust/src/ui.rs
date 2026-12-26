// GDI canvas, theme and classic 2009 browser chrome for the Rust build.
use crate::platform::*;
use crate::state::*;
use crate::strings::*;

pub const DT_LEFT: u32 = 0x0000;
pub const DT_CENTER: u32 = 0x0001;
pub const DT_RIGHT: u32 = 0x0002;
pub const DT_VCENTER: u32 = 0x0004;
pub const DT_WORDBREAK: u32 = 0x0010;
pub const DT_SINGLELINE: u32 = 0x0020;
pub const DT_NOPREFIX: u32 = 0x0800;
pub const DT_UNDERLINE: u32 = 0x2000;
pub const DT_END_ELLIPSIS: u32 = 0x8000;

#[derive(Clone, Copy)]
pub struct Theme {
    pub chrome_top: u32,
    pub chrome_bottom: u32,
    pub chrome_bar: u32,
    pub chrome_border: u32,
    pub tab_active: u32,
    pub tab_idle: u32,
    pub tab_active_text: u32,
    pub tab_idle_text: u32,
    pub page: u32,
    pub panel: u32,
    pub panel_border: u32,
    pub text: u32,
    pub muted: u32,
    pub heading: u32,
    pub link: u32,
    pub btn_face: u32,
    pub btn_border: u32,
    pub btn_text: u32,
    pub accent: u32,
    pub accent_text: u32,
    pub accent_edge: u32,
    pub brand_green: u32,
    pub brand_pink: u32,
    pub status_bg: u32,
    pub error_text: u32,
}

pub fn theme_for(dark: bool) -> Theme {
    if dark {
        Theme {
            chrome_top: rgb(38, 50, 63),
            chrome_bottom: rgb(26, 35, 45),
            chrome_bar: rgb(33, 44, 56),
            chrome_border: rgb(12, 17, 23),
            tab_active: rgb(45, 59, 75),
            tab_idle: rgb(24, 33, 43),
            tab_active_text: rgb(230, 238, 246),
            tab_idle_text: rgb(180, 196, 212),
            page: rgb(19, 28, 37),
            panel: rgb(27, 39, 51),
            panel_border: rgb(51, 70, 90),
            text: rgb(230, 238, 246),
            muted: rgb(157, 176, 195),
            heading: rgb(191, 216, 240),
            link: rgb(124, 192, 255),
            btn_face: rgb(42, 57, 72),
            btn_border: rgb(74, 96, 118),
            btn_text: rgb(230, 238, 246),
            accent: rgb(60, 127, 196),
            accent_text: rgb(255, 255, 255),
            accent_edge: rgb(28, 72, 120),
            brand_green: rgb(143, 190, 50),
            brand_pink: rgb(232, 76, 150),
            status_bg: rgb(26, 35, 45),
            error_text: rgb(255, 150, 150),
        }
    } else {
        Theme {
            chrome_top: rgb(233, 239, 247),
            chrome_bottom: rgb(198, 212, 230),
            chrome_bar: rgb(226, 232, 240),
            chrome_border: rgb(143, 163, 184),
            tab_active: rgb(255, 255, 255),
            tab_idle: rgb(213, 223, 236),
            tab_active_text: rgb(16, 58, 99),
            tab_idle_text: rgb(42, 59, 76),
            page: rgb(255, 255, 255),
            panel: rgb(245, 248, 252),
            panel_border: rgb(184, 199, 217),
            text: rgb(27, 37, 48),
            muted: rgb(85, 103, 122),
            heading: rgb(20, 61, 102),
            link: rgb(6, 69, 173),
            btn_face: rgb(220, 227, 236),
            btn_border: rgb(143, 163, 184),
            btn_text: rgb(20, 33, 46),
            accent: rgb(46, 111, 183),
            accent_text: rgb(255, 255, 255),
            accent_edge: rgb(29, 78, 132),
            brand_green: rgb(127, 181, 24),
            brand_pink: rgb(216, 28, 127),
            status_bg: rgb(226, 232, 240),
            error_text: rgb(176, 0, 32),
        }
    }
}

pub fn fill_rect(hdc: HDC, x: i32, y: i32, w: i32, h: i32, color: u32) {
    if w <= 0 || h <= 0 {
        return;
    }
    unsafe {
        let r = Rect::new(x, y, w, h);
        let br = CreateSolidBrush(color);
        FillRect(hdc, &r, br);
        DeleteObject(br);
    }
}

fn lighten(color: u32, amount: i32) -> u32 {
    let r = ((color & 0xff) as i32 + amount).min(255);
    let g = (((color >> 8) & 0xff) as i32 + amount).min(255);
    let b = (((color >> 16) & 0xff) as i32 + amount).min(255);
    rgb(r, g, b)
}

fn v_gradient(hdc: HDC, x: i32, y: i32, w: i32, h: i32, top: u32, bottom: u32) {
    if h <= 0 || w <= 0 {
        return;
    }
    let (tr, tg, tb) = ((top & 0xff) as i32, ((top >> 8) & 0xff) as i32, ((top >> 16) & 0xff) as i32);
    let (br, bg, bb) = ((bottom & 0xff) as i32, ((bottom >> 8) & 0xff) as i32, ((bottom >> 16) & 0xff) as i32);
    for i in 0..h {
        let (r, g, b) = if h > 1 {
            (
                tr + (br - tr) * i / (h - 1),
                tg + (bg - tg) * i / (h - 1),
                tb + (bb - tb) * i / (h - 1),
            )
        } else {
            (tr, tg, tb)
        };
        fill_rect(hdc, x, y + i, w, 1, rgb(r, g, b));
    }
}

pub struct Canvas<'a> {
    pub hdc: HDC,
    pub app: &'a mut App,
    pub th: Theme,
    pub lang: String,
    pub vy: i32,
    pub vw: i32,
    pub vh: i32,
    pub scroll: i32,
}

impl<'a> Canvas<'a> {
    pub fn abs_y(&self, local: i32) -> i32 {
        self.vy - self.scroll + local
    }

    pub fn add_region(&mut self, x: i32, y: i32, w: i32, h: i32, action: &str) {
        let top = self.abs_y(y);
        let bottom = top + h;
        let (vt, vb) = (self.vy, self.vy + self.vh);
        if bottom <= vt || top >= vb {
            return;
        }
        let top = top.max(vt);
        let bottom = bottom.min(vb);
        self.app
            .regions
            .push((Rect { left: x, top, right: x + w, bottom }, action.to_string()));
    }

    pub fn fill(&self, x: i32, y: i32, w: i32, h: i32, color: u32) {
        fill_rect(self.hdc, x, self.abs_y(y), w, h, color);
    }

    pub fn border(&self, x: i32, y: i32, w: i32, h: i32, color: u32) {
        self.fill(x, y, w, 1, color);
        self.fill(x, y + h - 1, w, 1, color);
        self.fill(x, y, 1, h, color);
        self.fill(x + w - 1, y, 1, h, color);
    }

    pub fn panel(&self, x: i32, y: i32, w: i32, h: i32) {
        self.fill(x, y, w, h, self.th.panel);
        self.border(x, y, w, h, self.th.panel_border);
    }

    pub fn circle(&self, x: i32, y: i32, size: i32, color: u32) {
        unsafe {
            let br = CreateSolidBrush(color);
            let old_br = SelectObject(self.hdc, br);
            let old_pen = SelectObject(self.hdc, GetStockObject(8)); // NULL_PEN
            let top = self.abs_y(y);
            Ellipse(self.hdc, x, top, x + size, top + size);
            SelectObject(self.hdc, old_pen);
            SelectObject(self.hdc, old_br);
            DeleteObject(br);
        }
    }

    pub fn text(
        &self,
        x: i32,
        y: i32,
        w: i32,
        h: i32,
        s: &str,
        px: i32,
        color: u32,
        bold: bool,
        format: u32,
    ) {
        self.app
            .draw_text(self.hdc, s, x, self.abs_y(y), w, h, px, color, bold, format | DT_NOPREFIX);
    }

    pub fn text_wrap(&self, x: i32, y: i32, w: i32, s: &str, px: i32, color: u32, bold: bool) -> i32 {
        let h = self.app.measure_wrapped(self.hdc, s, px, bold, w);
        if h > 0 {
            self.app
                .draw_text(self.hdc, s, x, self.abs_y(y), w, h, px, color, bold, DT_WORDBREAK | DT_NOPREFIX);
        }
        h
    }

    pub fn link_color(
        &mut self,
        x: i32,
        y: i32,
        s: &str,
        action: &str,
        px: i32,
        bold: bool,
        color: u32,
    ) -> i32 {
        let w = self.app.measure_text(s, px, bold) + 2;
        self.app.draw_text(
            self.hdc,
            s,
            x,
            self.abs_y(y),
            w + 2,
            px + 8,
            px,
            color,
            bold,
            DT_SINGLELINE | DT_UNDERLINE | DT_NOPREFIX,
        );
        self.add_region(x - 1, y - 2, w + 4, px + 10, action);
        w
    }

    pub fn link(&mut self, x: i32, y: i32, s: &str, action: &str, px: i32, bold: bool) -> i32 {
        let col = self.th.link;
        self.link_color(x, y, s, action, px, bold, col)
    }

    pub fn nav_link(&mut self, x: i32, y: i32, s: &str, action: &str, px: i32, bold: bool) -> i32 {
        let w = self.app.measure_text(s, px, bold) + 2;
        let col = if bold { self.th.heading } else { self.th.link };
        self.app.draw_text(
            self.hdc,
            s,
            x,
            self.abs_y(y),
            w + 2,
            px + 8,
            px,
            col,
            bold,
            DT_SINGLELINE | DT_NOPREFIX,
        );
        self.add_region(x - 2, y - 3, w + 4, px + 10, action);
        w
    }

    pub fn button(&mut self, x: i32, y: i32, w: i32, h: i32, label: &str, action: &str, primary: bool) {
        let (base, edge, txt) = if primary {
            (self.th.accent, self.th.accent_edge, self.th.accent_text)
        } else {
            (self.th.btn_face, self.th.btn_border, self.th.btn_text)
        };
        self.fill(x, y, w, h, base);
        self.fill(x + 1, y + 1, w - 2, 1, lighten(base, 38));
        self.fill(x, y + h - 1, w, 1, edge);
        self.fill(x, y, 1, h, edge);
        self.fill(x + w - 1, y, 1, h, edge);
        self.app.draw_text(
            self.hdc,
            label,
            x,
            self.abs_y(y),
            w,
            h,
            12,
            txt,
            primary,
            DT_CENTER | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX | DT_END_ELLIPSIS,
        );
        self.add_region(x, y, w, h, action);
    }

    pub fn input(&mut self, id: i32, x: i32, y: i32, w: i32, h: i32) {
        self.app.edit_rects.insert(id, Rect::new(x, y, w, h));
    }

    pub fn avatar(&self, x: i32, y: i32, size: i32, u: Option<&serde_json::Value>) {
        let mut color = self.th.accent;
        let mut initial = "?".to_string();
        if let Some(u) = u {
            color = parse_hex_color(vs(u, "color"), self.th.accent);
            initial = initial_of(&display_name(u));
        }
        self.circle(x, y, size, color);
        self.text(
            x,
            y + size / 5,
            size,
            size - size / 5,
            &initial,
            size / 2,
            rgb(255, 255, 255),
            true,
            DT_CENTER | DT_SINGLELINE,
        );
    }
}

fn paint_chrome(app: &mut App, hdc: HDC, w: i32, h: i32, th: &Theme, lang: &str) {
    // Toolbar.
    v_gradient(hdc, 0, 0, w, TOOLBAR_H, th.chrome_top, th.chrome_bottom);
    fill_rect(hdc, 0, TOOLBAR_H - 1, w, 1, th.chrome_border);

    // Tabs.
    fill_rect(hdc, 0, TOOLBAR_H, w, TABS_H, th.chrome_bar);
    fill_rect(hdc, 0, TOOLBAR_H + TABS_H - 1, w, 1, th.chrome_border);
    let mut x = 6;
    for i in 0..app.tabs.len() {
        let full = t(lang, route_title_key(&app.tabs[i].route));
        let title = truncate(&full, 24);
        let active = i == app.active;
        let mut tw = app.measure_text(&title, 12, active) + 46;
        if tw < 100 {
            tw = 100;
        }
        if x + tw > w - 34 {
            break;
        }
        if active {
            fill_rect(hdc, x, TOOLBAR_H + 3, tw, TABS_H - 3, th.tab_active);
            fill_rect(hdc, x, TOOLBAR_H + 3, tw, 2, th.accent);
            fill_rect(hdc, x, TOOLBAR_H + 3, 1, TABS_H - 3, th.chrome_border);
            fill_rect(hdc, x + tw - 1, TOOLBAR_H + 3, 1, TABS_H - 3, th.chrome_border);
        } else {
            fill_rect(hdc, x, TOOLBAR_H + 6, tw, TABS_H - 6, th.tab_idle);
            fill_rect(hdc, x, TOOLBAR_H + 6, tw, 1, th.chrome_border);
        }
        let col = if active { th.tab_active_text } else { th.tab_idle_text };
        app.draw_text(
            hdc,
            &title,
            x + 10,
            TOOLBAR_H + 8,
            tw - 32,
            18,
            12,
            col,
            active,
            DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS | DT_NOPREFIX,
        );
        let cx = x + tw - 22;
        app.draw_text(
            hdc,
            "x",
            cx,
            TOOLBAR_H + 8,
            18,
            16,
            11,
            th.muted,
            false,
            DT_CENTER | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
        );
        app.regions.push((Rect::new(cx, TOOLBAR_H + 5, 18, 20), format!("act:closetab:{}", i)));
        app.regions.push((Rect::new(x, TOOLBAR_H + 3, tw, TABS_H - 3), format!("act:selecttab:{}", i)));
        x += tw + 2;
    }
    app.draw_text(
        hdc,
        "+",
        x + 2,
        TOOLBAR_H + 7,
        24,
        18,
        15,
        th.text,
        true,
        DT_CENTER | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
    );
    app.regions.push((Rect::new(x, TOOLBAR_H + 4, 26, 22), "act:newtab".into()));

    // Bookmarks.
    let bm_y = TOOLBAR_H + TABS_H;
    fill_rect(hdc, 0, bm_y, w, BM_H, th.chrome_bar);
    fill_rect(hdc, 0, bm_y + BM_H - 1, w, 1, th.chrome_border);
    let mut bx = 8;
    let cur_path = Loc::parse(&app.active_tab().route).path;
    for (key, route) in BOOKMARKS {
        let label = t(lang, key);
        let bw = app.measure_text(&label, 11, false) + 14;
        if bx + bw > w - 8 {
            break;
        }
        let col = if cur_path == route.trim_start_matches('#') {
            th.heading
        } else {
            th.link
        };
        app.draw_text(
            hdc,
            &label,
            bx + 7,
            bm_y + 5,
            bw - 14,
            16,
            11,
            col,
            false,
            DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
        );
        app.regions
            .push((Rect::new(bx, bm_y + 2, bw, BM_H - 4), format!("nav:{}", route)));
        bx += bw;
    }

    // Status bar.
    let sy = h - STATUS_H;
    fill_rect(hdc, 0, sy, w, STATUS_H, th.status_bg);
    fill_rect(hdc, 0, sy, w, 1, th.chrome_border);
    let col = if app.status_err { th.error_text } else { th.text };
    let status_text = app.status.clone();
    app.draw_text(
        hdc,
        &status_text,
        8,
        sy + 3,
        w - 330,
        16,
        11,
        col,
        false,
        DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS | DT_NOPREFIX,
    );
    let mut rx = w - 8;
    let ver = format!("TRILORA Desktop {}", crate::api::APP_VERSION);
    let vw = app.measure_text(&ver, 11, false);
    rx -= vw;
    app.draw_text(
        hdc,
        &ver,
        rx,
        sy + 3,
        vw + 2,
        16,
        11,
        th.muted,
        false,
        DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
    );
    rx -= 8;
    let lang_label = if lang == "ro" { "EN" } else { "RO" };
    let theme_label = t(lang, &format!("theme.{}", app.settings.theme));
    for (text, action) in [
        (lang_label.to_string(), "act:lang_toggle"),
        (theme_label, "act:theme_cycle"),
    ] {
        let tw = app.measure_text(&text, 11, false) + 2;
        rx -= tw;
        app.draw_text(
            hdc,
            &text,
            rx,
            sy + 3,
            tw + 2,
            16,
            11,
            th.link,
            false,
            DT_RIGHT | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
        );
        app.regions
            .push((Rect::new(rx - 2, sy + 2, tw + 4, STATUS_H - 4), action.to_string()));
        rx -= 8;
        rx -= 6;
        app.draw_text(
            hdc,
            "|",
            rx,
            sy + 3,
            6,
            16,
            11,
            th.muted,
            false,
            DT_CENTER | DT_SINGLELINE | DT_VCENTER | DT_NOPREFIX,
        );
        rx -= 2;
    }
}

fn paint_scrollbar(hdc: HDC, w: i32, _h: i32, th: &Theme, content_h: i32, vh: i32, scroll: i32) {
    if content_h <= vh || vh <= 0 {
        return;
    }
    let x = w - 16;
    fill_rect(hdc, x, CONTENT_Y, 16, vh, th.chrome_bar);
    fill_rect(hdc, x, CONTENT_Y, 1, vh, th.chrome_border);
    let mut thumb_h = vh * vh / content_h;
    if thumb_h < 26 {
        thumb_h = 26;
    }
    let max_scroll = content_h - vh;
    let mut thumb_y = CONTENT_Y;
    if max_scroll > 0 {
        thumb_y += (vh - thumb_h) * scroll / max_scroll;
    }
    fill_rect(hdc, x + 3, thumb_y, 10, thumb_h, th.tab_idle);
    fill_rect(hdc, x + 3, thumb_y, 10, 1, th.chrome_border);
    fill_rect(hdc, x + 3, thumb_y + thumb_h - 1, 10, 1, th.chrome_border);
    fill_rect(hdc, x + 3, thumb_y, 1, thumb_h, th.chrome_border);
    fill_rect(hdc, x + 12, thumb_y, 1, thumb_h, th.chrome_border);
}

impl App {
    fn place_inputs(&mut self, h: i32) {
        let scroll = self.active_tab().scroll;
        let mut visible: Vec<i32> = Vec::new();
        let entries: Vec<(i32, Rect)> = self.edit_rects.iter().map(|(k, v)| (*k, *v)).collect();
        for (id, r) in entries {
            let Some(handle) = self.edits.get(&id).copied() else {
                continue;
            };
            let w = r.right - r.left;
            let ht = r.bottom - r.top;
            let ly = CONTENT_Y - scroll + r.top;
            if ly >= CONTENT_Y && ly + ht <= h - STATUS_H && r.left + w <= self.client_w - 16 {
                unsafe {
                    MoveWindow(handle, r.left, ly, w, ht, 1);
                    ShowWindow(handle, 5);
                }
                visible.push(id);
            }
        }
        for (id, handle) in self.edits.iter() {
            if !visible.contains(id) {
                unsafe {
                    ShowWindow(*handle, 0);
                }
            }
        }
    }

    pub fn paint(&mut self, hwnd: HWND) {
        unsafe {
            let mut ps: PaintStruct = std::mem::zeroed();
            let hdc = BeginPaint(hwnd, &mut ps);
            if hdc == 0 {
                return;
            }
            let mut rc = Rect::default();
            GetClientRect(hwnd, &mut rc);
            let (w, h) = (rc.right, rc.bottom);
            self.client_w = w;
            self.client_h = h;
            self.regions.clear();
            self.edit_rects.clear();
            if w < 240 || h < 220 {
                EndPaint(hwnd, &ps);
                return;
            }
            let lang = self.lang();
            let th = theme_for(self.dark());
            fill_rect(hdc, 0, 0, w, h, th.page);
            paint_chrome(self, hdc, w, h, &th, &lang);
            self.clamp_scroll();
            let active = self.active;
            let route = self.tabs[active].route.clone();
            let scroll = self.tabs[active].scroll;
            let vw = w - 16;
            let vh = h - CONTENT_Y - STATUS_H;
            let content_h;
            {
                let mut c = Canvas {
                    hdc,
                    app: self,
                    th,
                    lang: lang.clone(),
                    vy: CONTENT_Y,
                    vw,
                    vh,
                    scroll,
                };
                SaveDC(hdc);
                IntersectClipRect(hdc, 0, CONTENT_Y, vw, h - STATUS_H);
                content_h = c.paint_page(&Loc::parse(&route), vw);
            }
            RestoreDC(hdc, -1);
            self.scroll_max = if content_h > vh { content_h - vh } else { 0 };
            if self.tabs[active].scroll > self.scroll_max {
                self.tabs[active].scroll = self.scroll_max;
            }
            let scroll_now = self.tabs[active].scroll;
            paint_scrollbar(hdc, w, h, &th, content_h, vh, scroll_now);
            self.place_inputs(h);
            EndPaint(hwnd, &ps);
        }
    }
}
