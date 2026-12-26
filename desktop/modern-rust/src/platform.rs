// Win32 platform layer for the Rust modern build (Windows 10/11, x64).
// No webview and no browser engine: classic native controls + GDI drawing.
use crate::api::{self, ApiErr, APP_VERSION, SITE_URL};
use crate::state::*;
use crate::strings::*;
use std::collections::HashMap;
use std::ffi::c_void;
use std::ptr::{null, null_mut};
use std::sync::mpsc::{self, Receiver, Sender};
use std::thread;

pub type HWND = isize;
type HINSTANCE = isize;
type HICON = isize;
type HCURSOR = isize;
type HBRUSH = isize;
pub type HFONT = isize;
pub type HMENU = isize;
type WPARAM = usize;
type LPARAM = isize;
type LRESULT = isize;
pub type HDC = isize;

pub const TOOLBAR_H: i32 = 36;
pub const TABS_H: i32 = 28;
pub const BM_H: i32 = 26;
pub const STATUS_H: i32 = 22;
pub const CONTENT_Y: i32 = TOOLBAR_H + TABS_H + BM_H;

pub const ID_BTN_BACK: i32 = 1001;
pub const ID_BTN_FWD: i32 = 1002;
pub const ID_BTN_RELOAD: i32 = 1003;
pub const ID_BTN_HOME: i32 = 1004;
pub const ID_BTN_GO: i32 = 1005;
pub const ID_BTN_SEARCH: i32 = 1006;
pub const ID_ADDR: i32 = 1010;
pub const ID_SEARCH: i32 = 1011;
pub const ID_LOGIN_ID: i32 = 1101;
pub const ID_LOGIN_PASS: i32 = 1102;
pub const ID_REG_USER: i32 = 1111;
pub const ID_REG_NAME: i32 = 1112;
pub const ID_REG_EMAIL: i32 = 1113;
pub const ID_REG_PASS: i32 = 1114;
pub const ID_REG_CONFIRM: i32 = 1115;
pub const ID_POST_EDIT: i32 = 1121;
pub const ID_COMMENT_EDIT: i32 = 1122;
pub const ID_MSG_TO: i32 = 1123;
pub const ID_MSG_TEXT: i32 = 1124;

const WM_CREATE: u32 = 0x0001;
const WM_DESTROY: u32 = 0x0002;
const WM_SIZE: u32 = 0x0005;
const WM_PAINT: u32 = 0x000F;
const WM_CLOSE: u32 = 0x0010;
const WM_SETFONT: u32 = 0x0030;
const WM_KEYDOWN: u32 = 0x0100;
const WM_COMMAND: u32 = 0x0111;
const WM_TIMER: u32 = 0x0113;
const WM_MOUSEWHEEL: u32 = 0x020A;
const WM_LBUTTONDOWN: u32 = 0x0201;
const WM_ERASEBKGND: u32 = 0x0014;

const SW_HIDE: i32 = 0;
const SW_SHOW: i32 = 5;
const MB_OK: u32 = 0;
const MB_ICONERROR: u32 = 0x10;

const WS_CHILD: u32 = 0x4000_0000;
const WS_VISIBLE: u32 = 0x1000_0000;
const WS_TABSTOP: u32 = 0x0001_0000;
const ES_AUTOHSCROLL: u32 = 0x0080;
const ES_PASSWORD: u32 = 0x0020;
const WS_EX_CLIENTEDGE: u32 = 0x0200;

#[repr(C)]
#[derive(Clone, Copy, Default, Debug)]
pub struct Rect {
    pub left: i32,
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
}

impl Rect {
    pub fn new(x: i32, y: i32, w: i32, h: i32) -> Rect {
        Rect {
            left: x,
            top: y,
            right: x + w,
            bottom: y + h,
        }
    }
}

#[repr(C)]
pub struct WndClassExW {
    pub cb_size: u32,
    pub style: u32,
    lpfn_wnd_proc: usize,
    cb_cls_extra: i32,
    cb_wnd_extra: i32,
    h_instance: HINSTANCE,
    h_icon: HICON,
    h_cursor: HCURSOR,
    hbr_background: HBRUSH,
    lpsz_menu_name: *const u16,
    lpsz_class_name: *const u16,
    h_icon_sm: HICON,
}

#[repr(C)]
pub struct Point {
    x: i32,
    y: i32,
}

#[repr(C)]
pub struct Msg {
    hwnd: HWND,
    message: u32,
    w_param: WPARAM,
    l_param: LPARAM,
    time: u32,
    pt: Point,
}

#[repr(C)]
pub struct PaintStruct {
    hdc: isize,
    f_erase: i32,
    rc_paint: Rect,
    f_restore: i32,
    f_inc_update: i32,
    rgb_reserved: [u8; 32],
}

#[repr(C)]
pub struct Size {
    pub cx: i32,
    pub cy: i32,
}

#[link(name = "user32")]
unsafe extern "system" {
    pub fn RegisterClassExW(lp_wnd_class: *const WndClassExW) -> u16;
    pub fn CreateWindowExW(
        dw_ex_style: u32,
        lp_class_name: *const u16,
        lp_window_name: *const u16,
        dw_style: u32,
        x: i32,
        y: i32,
        n_width: i32,
        n_height: i32,
        h_wnd_parent: HWND,
        h_menu: isize,
        h_instance: HINSTANCE,
        lp_param: *mut c_void,
    ) -> HWND;
    pub fn DefWindowProcW(h_wnd: HWND, msg: u32, w_param: WPARAM, l_param: LPARAM) -> LRESULT;
    pub fn ShowWindow(h_wnd: HWND, n_cmd_show: i32) -> i32;
    pub fn UpdateWindow(h_wnd: HWND) -> i32;
    pub fn GetMessageW(lp_msg: *mut Msg, h_wnd: HWND, w_msg_filter_min: u32, w_msg_filter_max: u32) -> i32;
    pub fn TranslateMessage(lp_msg: *const Msg) -> i32;
    pub fn DispatchMessageW(lp_msg: *const Msg) -> LRESULT;
    pub fn PostQuitMessage(n_exit_code: i32);
    pub fn SendMessageW(h_wnd: HWND, msg: u32, w_param: WPARAM, l_param: LPARAM) -> LRESULT;
    pub fn SetWindowTextW(h_wnd: HWND, lp_string: *const u16) -> i32;
    pub fn GetWindowTextLengthW(h_wnd: HWND) -> i32;
    pub fn GetWindowTextW(h_wnd: HWND, lp_string: *mut u16, n_max_count: i32) -> i32;
    pub fn MessageBoxW(h_wnd: HWND, lp_text: *const u16, lp_caption: *const u16, u_type: u32) -> i32;
    pub fn LoadIconW(h_instance: HINSTANCE, lp_icon_name: *const u16) -> HICON;
    pub fn LoadCursorW(h_instance: HINSTANCE, lp_cursor_name: *const u16) -> HCURSOR;
    pub fn DestroyWindow(h_wnd: HWND) -> i32;
    pub fn SetFocus(h_wnd: HWND) -> HWND;
    pub fn GetFocus() -> HWND;
    pub fn BeginPaint(h_wnd: HWND, lp_paint: *mut PaintStruct) -> isize;
    pub fn EndPaint(h_wnd: HWND, lp_paint: *const PaintStruct) -> i32;
    pub fn GetClientRect(h_wnd: HWND, lp_rect: *mut Rect) -> i32;
    pub fn InvalidateRect(h_wnd: HWND, lp_rect: *const Rect, b_erase: i32) -> i32;
    pub fn FillRect(hdc: HDC, lp_rect: *const Rect, hbr: HBRUSH) -> i32;
    pub fn MoveWindow(h_wnd: HWND, x: i32, y: i32, w: i32, h: i32, repaint: i32) -> i32;
    pub fn SetTimer(h_wnd: HWND, id: usize, elapse: u32, func: *const c_void) -> usize;
    pub fn KillTimer(h_wnd: HWND, id: usize) -> i32;
    pub fn SetMenu(h_wnd: HWND, h_menu: HMENU) -> i32;
    pub fn CreateMenu() -> HMENU;
    pub fn CreatePopupMenu() -> HMENU;
    pub fn AppendMenuW(h_menu: HMENU, u_flags: u32, u_id_new_item: usize, lp_new_item: *const u16) -> i32;
    pub fn DrawMenuBar(h_wnd: HWND) -> i32;
    pub fn DestroyMenu(h_menu: HMENU) -> i32;
    pub fn SetForegroundWindow(h_wnd: HWND) -> i32;
    pub fn DrawTextW(hdc: HDC, text: *const u16, count: i32, rect: *mut Rect, format: u32) -> i32;
    pub fn GetDC(h_wnd: HWND) -> HDC;
    pub fn ReleaseDC(h_wnd: HWND, hdc: HDC) -> i32;
    pub fn OpenClipboard(h_wnd: HWND) -> i32;
    pub fn EmptyClipboard() -> i32;
    pub fn SetClipboardData(fmt: u32, h_mem: isize) -> isize;
    pub fn CloseClipboard() -> i32;
}

#[link(name = "gdi32")]
unsafe extern "system" {
    pub fn GetStockObject(i: i32) -> isize;
    pub fn CreateSolidBrush(color: u32) -> HBRUSH;
    pub fn DeleteObject(h: isize) -> i32;
    pub fn SelectObject(hdc: HDC, h: isize) -> isize;
    pub fn SetBkMode(hdc: HDC, mode: i32) -> i32;
    pub fn SetTextColor(hdc: HDC, color: u32) -> u32;
    pub fn CreateFontW(
        height: i32,
        width: i32,
        escapement: i32,
        orientation: i32,
        weight: i32,
        italic: u32,
        underline: u32,
        strike_out: u32,
        char_set: u32,
        out_precision: u32,
        clip_precision: u32,
        quality: u32,
        pitch_and_family: u32,
        face: *const u16,
    ) -> HFONT;
    pub fn RoundRect(hdc: HDC, left: i32, top: i32, right: i32, bottom: i32, width: i32, height: i32) -> i32;
    pub fn Ellipse(hdc: HDC, left: i32, top: i32, right: i32, bottom: i32) -> i32;
    pub fn GetTextExtentPoint32W(hdc: HDC, text: *const u16, c: i32, size: *mut Size) -> i32;
    pub fn SaveDC(hdc: HDC) -> i32;
    pub fn RestoreDC(hdc: HDC, saved: i32) -> i32;
    pub fn IntersectClipRect(hdc: HDC, left: i32, top: i32, right: i32, bottom: i32) -> i32;
}

#[link(name = "kernel32")]
unsafe extern "system" {
    pub fn GetModuleHandleW(lp_module_name: *const u16) -> HINSTANCE;
    pub fn GlobalAlloc(flags: u32, bytes: usize) -> isize;
    pub fn GlobalLock(h_mem: isize) -> *mut c_void;
    pub fn GlobalUnlock(h_mem: isize) -> i32;
}

#[link(name = "shell32")]
unsafe extern "system" {
    pub fn ShellExecuteW(
        h_wnd: HWND,
        lp_operation: *const u16,
        lp_file: *const u16,
        lp_parameters: *const u16,
        lp_directory: *const u16,
        n_show_cmd: i32,
    ) -> isize;
}

#[link(name = "advapi32")]
unsafe extern "system" {
    pub fn RegOpenKeyExW(
        h_key: isize,
        lp_sub_key: *const u16,
        ul_options: u32,
        sam_desired: u32,
        phk_result: *mut isize,
    ) -> i32;
    pub fn RegQueryValueExW(
        h_key: isize,
        lp_value_name: *const u16,
        lp_reserved: *mut u32,
        lp_type: *mut u32,
        lp_data: *mut u8,
        lpcb_data: *mut u32,
    ) -> i32;
    pub fn RegCloseKey(h_key: isize) -> i32;
}

pub fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

pub fn rgb(r: i32, g: i32, b: i32) -> u32 {
    (r as u32 & 0xff) | ((g as u32 & 0xff) << 8) | ((b as u32 & 0xff) << 16)
}

pub fn parse_hex_color(s: &str, fallback: u32) -> u32 {
    let s = s.trim().trim_start_matches('#');
    if s.len() != 6 {
        return fallback;
    }
    match u32::from_str_radix(s, 16) {
        Ok(v) => rgb(((v >> 16) & 0xff) as i32, ((v >> 8) & 0xff) as i32, (v & 0xff) as i32),
        Err(_) => fallback,
    }
}

pub fn open_url(url: &str) {
    unsafe {
        let op = wide("open");
        let target = wide(url);
        ShellExecuteW(0, op.as_ptr(), target.as_ptr(), null(), null(), 1);
    }
}

pub fn copy_clipboard(text: &str) {
    unsafe {
        if OpenClipboard(0) == 0 {
            return;
        }
        EmptyClipboard();
        let utf16: Vec<u16> = text.encode_utf16().chain(std::iter::once(0)).collect();
        let bytes = utf16.len() * 2;
        let hmem = GlobalAlloc(0x0002, bytes);
        if hmem != 0 {
            let ptr = GlobalLock(hmem) as *mut u16;
            if !ptr.is_null() {
                std::ptr::copy_nonoverlapping(utf16.as_ptr(), ptr, utf16.len());
                GlobalUnlock(hmem);
                SetClipboardData(13, hmem);
            }
        }
        CloseClipboard();
    }
}

pub fn system_is_dark() -> bool {
    unsafe {
        let mut hkey: isize = 0;
        let sub = wide(r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
        if RegOpenKeyExW(0x8000_0001isize as isize, sub.as_ptr(), 0, 0x20019, &mut hkey) != 0 {
            return false;
        }
        let name = wide("AppsUseLightTheme");
        let mut val: u32 = 0;
        let mut typ: u32 = 0;
        let mut size: u32 = 4;
        let ok = RegQueryValueExW(
            hkey,
            name.as_ptr(),
            null_mut(),
            &mut typ,
            &mut val as *mut u32 as *mut u8,
            &mut size,
        );
        RegCloseKey(hkey);
        ok == 0 && val == 0
    }
}

fn msg_box(title: &str, text: &str, flags: u32) {
    unsafe {
        let t = wide(title);
        let m = wide(text);
        MessageBoxW(0, m.as_ptr(), t.as_ptr(), flags);
    }
}

#[derive(Clone)]
pub struct Job {
    pub kind: String,
    pub id: String,
    pub a: String,
    pub b: String,
    pub c: String,
    pub d: String,
    pub e: String,
    pub token: String,
}

impl Job {
    pub fn new(kind: &str, token: &str) -> Job {
        Job {
            kind: kind.into(),
            id: String::new(),
            a: String::new(),
            b: String::new(),
            c: String::new(),
            d: String::new(),
            e: String::new(),
            token: token.into(),
        }
    }
}

pub struct JobResult {
    pub job: Job,
    pub state: Option<State>,
    pub token: String,
    pub msg_key: String,
    pub flash_arg: String,
    pub err: Option<ApiErr>,
}

fn run_job(j: Job) -> JobResult {
    let mut res = JobResult {
        job: j.clone(),
        state: None,
        token: String::new(),
        msg_key: String::new(),
        flash_arg: String::new(),
        err: None,
    };
    match j.kind.as_str() {
        "state" | "refresh" => match api::load_state(&j.token) {
            Ok(s) => res.state = Some(s),
            Err(e) => res.err = Some(e),
        },
        "login" => match api::sign_in(&j.a, &j.b) {
            Ok(tok) => {
                res.token = tok.clone();
                match api::load_state(&tok) {
                    Ok(s) => {
                        if s.current_user.is_empty() {
                            res.err = Some(ApiErr::key("session"));
                        } else {
                            res.msg_key = "signed_in".into();
                            res.state = Some(s);
                        }
                    }
                    Err(e) => res.err = Some(e),
                }
            }
            Err(e) => res.err = Some(e),
        },
        "register" => match api::register(&j.a, &j.b, &j.c, &j.d, &j.e) {
            Ok((tok, confirm)) => {
                if confirm {
                    res.msg_key = "confirm_email".into();
                    return res;
                }
                res.token = tok.clone();
                match api::load_state(&tok) {
                    Ok(s) => {
                        res.msg_key = "signed_in".into();
                        res.state = Some(s);
                    }
                    Err(e) => res.err = Some(e),
                }
            }
            Err(e) => res.err = Some(e),
        },
        "logout" => {
            api::logout(&j.token);
            match api::load_state("") {
                Ok(s) => res.state = Some(s),
                Err(e) => res.err = Some(e),
            }
        }
        "post" => {
            res.msg_key = "posted".into();
            res.err = api::add_post(&j.token, &j.a).err();
        }
        "like_post" => res.err = api::toggle_post_like(&j.token, &j.id).err(),
        "like_media" => res.err = api::toggle_media_like(&j.token, &j.id).err(),
        "comment" => {
            res.msg_key = "commented".into();
            res.err = api::add_comment(&j.token, &j.id, &j.a).err();
        }
        "follow" => {
            res.msg_key = "followed".into();
            res.flash_arg = j.a.clone();
            res.err = api::toggle_follow(&j.token, &j.a).err();
        }
        "unfollow" => {
            res.msg_key = "unfollowed".into();
            res.flash_arg = j.a.clone();
            res.err = api::toggle_follow(&j.token, &j.a).err();
        }
        "message" => {
            res.msg_key = "message_sent".into();
            res.err = api::send_message(&j.token, &j.a, &j.b).err();
        }
        "mark_read" => {
            res.msg_key = "marked".into();
            res.err = api::mark_conversation_read(&j.token, &j.a).err();
        }
        "mark_all" => {
            res.msg_key = "marked".into();
            res.err = api::mark_notifications_read(&j.token).err();
        }
        "join" => {
            res.msg_key = "joined".into();
            res.err = api::toggle_community(&j.token, &j.id).err();
        }
        "leave" => {
            res.msg_key = "left".into();
            res.err = api::toggle_community(&j.token, &j.id).err();
        }
        _ => res.err = Some(ApiErr::key("generic")),
    }
    if res.err.is_none() && res.state.is_none() && j.kind != "register" {
        match api::load_state(&j.token) {
            Ok(s) => res.state = Some(s),
            Err(e) => res.err = Some(e),
        }
    }
    res
}

pub struct App {
    pub settings: Settings,
    pub state: State,
    pub token: String,
    pub tabs: Vec<Tab>,
    pub active: usize,
    pub status: String,
    pub status_err: bool,
    pub search_query: String,
    pub busy: bool,
    pub scroll_max: i32,
    pub client_w: i32,
    pub client_h: i32,
    pub regions: Vec<(Rect, String)>,
    pub edit_rects: HashMap<i32, Rect>,
    pub hwnd: HWND,
    pub addr_h: HWND,
    pub search_h: HWND,
    pub btns: HashMap<i32, HWND>,
    pub edits: HashMap<i32, HWND>,
    pub fonts: HashMap<(i32, bool), HFONT>,
    pub menu: HMENU,
    job_tx: Sender<Job>,
    res_rx: Receiver<JobResult>,
}

static mut APP_PTR: *mut App = std::ptr::null_mut();

pub fn app() -> &'static mut App {
    unsafe { &mut *APP_PTR }
}

impl App {
    pub fn new() -> App {
        let (job_tx, job_rx) = mpsc::channel::<Job>();
        let (res_tx, res_rx) = mpsc::channel::<JobResult>();
        thread::spawn(move || {
            for j in job_rx {
                let _ = res_tx.send(run_job(j));
            }
        });
        App {
            settings: load_settings(),
            state: State::default(),
            token: String::new(),
            tabs: vec![Tab::new("#/")],
            active: 0,
            status: String::new(),
            status_err: false,
            search_query: String::new(),
            busy: false,
            scroll_max: 0,
            client_w: 0,
            client_h: 0,
            regions: Vec::new(),
            edit_rects: HashMap::new(),
            hwnd: 0,
            addr_h: 0,
            search_h: 0,
            btns: HashMap::new(),
            edits: HashMap::new(),
            fonts: HashMap::new(),
            menu: 0,
            job_tx,
            res_rx,
        }
    }

    pub fn lang(&self) -> String {
        if self.settings.lang == "ro" {
            "ro".into()
        } else {
            "en".into()
        }
    }

    pub fn dark(&self) -> bool {
        match self.settings.theme.as_str() {
            "dark" => true,
            "light" => false,
            _ => system_is_dark(),
        }
    }

    pub fn active_tab(&self) -> &Tab {
        &self.tabs[self.active.min(self.tabs.len().saturating_sub(1))]
    }

    pub fn set_status(&mut self, s: &str, is_err: bool) {
        self.status = s.to_string();
        self.status_err = is_err;
    }

    pub fn repaint(&self) {
        if self.hwnd != 0 {
            unsafe {
                InvalidateRect(self.hwnd, null(), 0);
            }
        }
    }

    pub fn font(&mut self, px: i32, bold: bool) -> HFONT {
        if let Some(h) = self.fonts.get(&(px, bold)) {
            return *h;
        }
        let face = wide("Tahoma");
        let h = unsafe {
            CreateFontW(
                -px,
                0,
                0,
                0,
                if bold { 700 } else { 400 },
                0,
                0,
                0,
                1,
                0,
                0,
                5,
                0,
                face.as_ptr(),
            )
        };
        self.fonts.insert((px, bold), h);
        h
    }

    pub fn measure_text(&self, s: &str, px: i32, bold: bool) -> i32 {
        unsafe {
            let dc = GetDC(0);
            if dc == 0 {
                return s.chars().count() as i32 * px / 2;
            }
            let mut face = wide("Tahoma");
            let font = CreateFontW(
                -px,
                0,
                0,
                0,
                if bold { 700 } else { 400 },
                0,
                0,
                0,
                1,
                0,
                0,
                5,
                0,
                face.as_ptr(),
            );
            let old = SelectObject(dc, font);
            let mut utf: Vec<u16> = s.encode_utf16().collect();
            if utf.is_empty() {
                utf.push(0);
            }
            let mut size = Size { cx: 0, cy: 0 };
            GetTextExtentPoint32W(dc, utf.as_ptr(), utf.len() as i32, &mut size);
            SelectObject(dc, old);
            DeleteObject(font);
            ReleaseDC(0, dc);
            let _ = &mut face;
            if size.cx < 0 {
                0
            } else {
                size.cx
            }
        }
    }

    pub fn draw_text(
        &self,
        hdc: HDC,
        s: &str,
        x: i32,
        y: i32,
        w: i32,
        h: i32,
        px: i32,
        color: u32,
        bold: bool,
        format: u32,
    ) {
        if w <= 0 || h <= 0 || s.is_empty() {
            return;
        }
        unsafe {
            let face = wide("Tahoma");
            let font = CreateFontW(
                -px,
                0,
                0,
                0,
                if bold { 700 } else { 400 },
                0,
                0,
                0,
                1,
                0,
                0,
                5,
                0,
                face.as_ptr(),
            );
            let old = SelectObject(hdc, font);
            SetBkMode(hdc, 1);
            SetTextColor(hdc, color);
            let mut rect = Rect {
                left: x,
                top: y,
                right: x + w,
                bottom: y + h,
            };
            let utf: Vec<u16> = s.encode_utf16().collect();
            DrawTextW(hdc, utf.as_ptr(), utf.len() as i32, &mut rect, format);
            SelectObject(hdc, old);
            DeleteObject(font);
        }
    }

    pub fn measure_wrapped(&self, hdc: HDC, s: &str, px: i32, bold: bool, w: i32) -> i32 {
        if s.is_empty() || w <= 0 {
            return 0;
        }
        unsafe {
            let face = wide("Tahoma");
            let font = CreateFontW(
                -px,
                0,
                0,
                0,
                if bold { 700 } else { 400 },
                0,
                0,
                0,
                1,
                0,
                0,
                5,
                0,
                face.as_ptr(),
            );
            let old = SelectObject(hdc, font);
            let mut rect = Rect {
                left: 0,
                top: 0,
                right: w,
                bottom: 0,
            };
            let utf: Vec<u16> = s.encode_utf16().collect();
            DrawTextW(hdc, utf.as_ptr(), utf.len() as i32, &mut rect, 0x0400 | 0x0010 | 0x0800);
            SelectObject(hdc, old);
            DeleteObject(font);
            (rect.bottom - rect.top) + 2
        }
    }

    pub fn control_text(&self, h: HWND) -> String {
        if h == 0 {
            return String::new();
        }
        unsafe {
            let n = GetWindowTextLengthW(h);
            if n <= 0 {
                return String::new();
            }
            let mut buf = vec![0u16; (n + 1) as usize];
            let got = GetWindowTextW(h, buf.as_mut_ptr(), n + 1);
            String::from_utf16_lossy(&buf[..got.max(0) as usize])
        }
    }

    pub fn edit_text(&self, id: i32) -> String {
        self.control_text(*self.edits.get(&id).unwrap_or(&0))
    }

    pub fn set_edit_text(&self, id: i32, text: &str) {
        if let Some(h) = self.edits.get(&id) {
            unsafe {
                let w = wide(text);
                SetWindowTextW(*h, w.as_ptr());
            }
        }
    }

    pub fn clear_edit(&self, id: i32) {
        self.set_edit_text(id, "");
    }

    pub fn focus_control(&self, h: HWND) {
        if h != 0 {
            unsafe {
                SetFocus(h);
            }
        }
    }

    pub fn create_controls(&mut self) {
        let lang = self.lang();
        let btn_style = WS_CHILD | WS_VISIBLE | WS_TABSTOP;
        let edit_style = WS_CHILD | WS_TABSTOP | ES_AUTOHSCROLL;
        let font = self.font(12, false);
        let hwnd = self.hwnd;

        let mk = |class: &str, text: &str, style: u32, ex: u32, id: i32, f: HFONT| -> HWND {
            unsafe {
                let c = wide(class);
                let txt = wide(text);
                let h = CreateWindowExW(
                    ex,
                    c.as_ptr(),
                    txt.as_ptr(),
                    style,
                    0,
                    0,
                    10,
                    10,
                    hwnd,
                    id as isize,
                    0,
                    null_mut(),
                );
                SendMessageW(h, WM_SETFONT, f as usize, 1);
                h
            }
        };
        for (id, key) in [
            (ID_BTN_BACK, "toolbar.back"),
            (ID_BTN_FWD, "toolbar.fwd"),
            (ID_BTN_RELOAD, "toolbar.reload"),
            (ID_BTN_HOME, "toolbar.home"),
            (ID_BTN_GO, "toolbar.go"),
            (ID_BTN_SEARCH, "toolbar.search"),
        ] {
            let h = mk("BUTTON", &t(&lang, key), btn_style, 0, id, font);
            self.btns.insert(id, h);
        }
        self.addr_h = mk("EDIT", "", edit_style, WS_EX_CLIENTEDGE, ID_ADDR, font);
        self.search_h = mk("EDIT", "", edit_style, WS_EX_CLIENTEDGE, ID_SEARCH, font);
        let pass_style = edit_style | ES_PASSWORD;
        let add_edit = |app: &mut App, id: i32, style: u32| {
            let h = mk("EDIT", "", style, WS_EX_CLIENTEDGE, id, font);
            app.edits.insert(id, h);
        };
        add_edit(self, ID_LOGIN_ID, edit_style);
        add_edit(self, ID_LOGIN_PASS, pass_style);
        add_edit(self, ID_REG_USER, edit_style);
        add_edit(self, ID_REG_NAME, edit_style);
        add_edit(self, ID_REG_EMAIL, edit_style);
        add_edit(self, ID_REG_PASS, pass_style);
        add_edit(self, ID_REG_CONFIRM, pass_style);
        add_edit(self, ID_POST_EDIT, edit_style);
        add_edit(self, ID_COMMENT_EDIT, edit_style);
        add_edit(self, ID_MSG_TO, edit_style);
        add_edit(self, ID_MSG_TEXT, edit_style);
        self.layout();
    }

    pub fn layout(&self) {
        if self.hwnd == 0 {
            return;
        }
        let mut rc = Rect::default();
        unsafe {
            GetClientRect(self.hwnd, &mut rc);
            let w = rc.right;
            let mv = |h: HWND, x: i32, y: i32, cw: i32, ch: i32| {
                if h != 0 {
                    MoveWindow(h, x, y, cw, ch, 1);
                }
            };
            mv(*self.btns.get(&ID_BTN_BACK).unwrap_or(&0), 6, 4, 62, 28);
            mv(*self.btns.get(&ID_BTN_FWD).unwrap_or(&0), 70, 4, 74, 28);
            mv(*self.btns.get(&ID_BTN_RELOAD).unwrap_or(&0), 146, 4, 64, 28);
            mv(*self.btns.get(&ID_BTN_HOME).unwrap_or(&0), 212, 4, 58, 28);
            let (search_btn_w, search_w) = (68, 150);
            let sb_x = w - 8 - search_btn_w;
            mv(*self.btns.get(&ID_BTN_SEARCH).unwrap_or(&0), sb_x, 4, search_btn_w, 28);
            let se_x = sb_x - 4 - search_w;
            mv(self.search_h, se_x, 4, search_w, 26);
            mv(*self.btns.get(&ID_BTN_GO).unwrap_or(&0), se_x - 4 - 40, 4, 40, 28);
            let mut addr_w = se_x - 4 - 40 - 8 - 274;
            if addr_w < 80 {
                addr_w = 80;
            }
            mv(self.addr_h, 274, 4, addr_w, 26);
        }
    }

    pub fn install_menu(&mut self) {
        let lang = self.lang();
        unsafe {
            let root = CreateMenu();
            let add = |menu: HMENU, flags: u32, id: usize, text: &str| {
                let w = wide(text);
                AppendMenuW(menu, flags, id, w.as_ptr());
            };
            const MF_STRING: u32 = 0x0000;
            const MF_POPUP: u32 = 0x0010;
            const MF_SEP: u32 = 0x0800;

            let file = CreatePopupMenu();
            add(file, MF_STRING, 40001, &t(&lang, "menu.newtab"));
            add(file, MF_STRING, 40002, &t(&lang, "menu.closetab"));
            add(file, MF_SEP, 0, "");
            add(file, MF_STRING, 40003, &t(&lang, "menu.signin"));
            add(file, MF_STRING, 40004, &t(&lang, "menu.signout"));
            add(file, MF_SEP, 0, "");
            add(file, MF_STRING, 40005, &t(&lang, "menu.exit"));
            add(root, MF_POPUP, file as usize, &t(&lang, "menu.file"));

            let edit = CreatePopupMenu();
            add(edit, MF_STRING, 40010, &t(&lang, "menu.copyaddr"));
            add(edit, MF_STRING, 40011, &t(&lang, "menu.focussearch"));
            add(root, MF_POPUP, edit as usize, &t(&lang, "menu.edit"));

            let view = CreatePopupMenu();
            add(view, MF_STRING, 40020, &t(&lang, "menu.reload"));
            add(view, MF_STRING, 40021, &t(&lang, "menu.back"));
            add(view, MF_STRING, 40022, &t(&lang, "menu.forward"));
            add(view, MF_STRING, 40023, &t(&lang, "menu.home"));
            add(view, MF_SEP, 0, "");
            let theme = CreatePopupMenu();
            add(theme, MF_STRING, 40030, &t(&lang, "menu.theme.light"));
            add(theme, MF_STRING, 40031, &t(&lang, "menu.theme.dark"));
            add(theme, MF_STRING, 40032, &t(&lang, "menu.theme.system"));
            add(view, MF_POPUP, theme as usize, &t(&lang, "menu.theme"));
            let language = CreatePopupMenu();
            add(language, MF_STRING, 40034, &t(&lang, "menu.lang.en"));
            add(language, MF_STRING, 40035, &t(&lang, "menu.lang.ro"));
            add(view, MF_POPUP, language as usize, &t(&lang, "menu.lang"));
            add(root, MF_POPUP, view as usize, &t(&lang, "menu.view"));

            let hist = CreatePopupMenu();
            add(hist, MF_STRING, 40021, &t(&lang, "menu.back"));
            add(hist, MF_STRING, 40022, &t(&lang, "menu.forward"));
            add(hist, MF_SEP, 0, "");
            add(hist, MF_STRING, 40023, &t(&lang, "menu.home"));
            add(root, MF_POPUP, hist as usize, &t(&lang, "menu.history"));

            let bms = CreatePopupMenu();
            for (i, (key, _)) in BOOKMARKS.iter().enumerate() {
                add(bms, MF_STRING, 40100 + i, &t(&lang, key));
            }
            add(root, MF_POPUP, bms as usize, &t(&lang, "menu.bookmarks"));

            let tools = CreatePopupMenu();
            add(tools, MF_STRING, 40040, &t(&lang, "menu.signin"));
            add(tools, MF_STRING, 40041, &t(&lang, "menu.signout"));
            add(tools, MF_SEP, 0, "");
            add(tools, MF_STRING, 40042, &t(&lang, "menu.settings"));
            add(tools, MF_STRING, 40043, &t(&lang, "menu.site"));
            add(root, MF_POPUP, tools as usize, &t(&lang, "menu.tools"));

            let help = CreatePopupMenu();
            add(help, MF_STRING, 40050, &t(&lang, "nav.faq"));
            add(help, MF_STRING, 40051, &t(&lang, "nav.downloads"));
            add(help, MF_STRING, 40052, &t(&lang, "nav.rules"));
            add(help, MF_SEP, 0, "");
            add(help, MF_STRING, 40053, &t(&lang, "menu.about"));
            add(root, MF_POPUP, help as usize, &t(&lang, "menu.help"));

            let old = self.menu;
            SetMenu(self.hwnd, root);
            DrawMenuBar(self.hwnd);
            self.menu = root;
            if old != 0 {
                DestroyMenu(old);
            }
        }
        for (id, key) in [
            (ID_BTN_BACK, "toolbar.back"),
            (ID_BTN_FWD, "toolbar.fwd"),
            (ID_BTN_RELOAD, "toolbar.reload"),
            (ID_BTN_HOME, "toolbar.home"),
            (ID_BTN_GO, "toolbar.go"),
            (ID_BTN_SEARCH, "toolbar.search"),
        ] {
            if let Some(h) = self.btns.get(&id) {
                unsafe {
                    let w = wide(&t(&lang, key));
                    SetWindowTextW(*h, w.as_ptr());
                }
            }
        }
    }

    pub fn start_job(&mut self, j: Job) {
        if self.busy {
            return;
        }
        self.busy = true;
        let loading = t(&self.lang(), "status.loading");
        self.set_status(&loading, false);
        self.repaint();
        let _ = self.job_tx.send(j);
    }

    pub fn drain_results(&mut self) {
        while let Ok(res) = self.res_rx.try_recv() {
            self.on_result(res);
        }
    }

    pub fn on_result(&mut self, res: JobResult) {
        self.busy = false;
        let lang = self.lang();
        if let Some(err) = res.err {
            let text = error_text(&lang, &err.key, &err.msg);
            self.set_status(&text, true);
            self.repaint();
            return;
        }
        if !res.token.is_empty() {
            self.token = res.token.clone();
        }
        if let Some(s) = res.state {
            self.state = s;
        }
        let kind = res.job.kind.as_str();
        match kind {
            "state" | "refresh" => {
                let ready = t(&lang, "status.ready");
                self.set_status(&ready, false);
            }
            "login" => {
                self.clear_edit(ID_LOGIN_ID);
                self.clear_edit(ID_LOGIN_PASS);
                let name = self
                    .state
                    .me()
                    .map(display_name)
                    .unwrap_or_default();
                let text = tf(&lang, "status.signed_in", &[&name]);
                self.set_status(&text, false);
                if Loc::parse(&self.active_tab().route).path == "/account" {
                    self.navigate("#/");
                }
            }
            "register" => {
                for id in [ID_REG_USER, ID_REG_NAME, ID_REG_EMAIL, ID_REG_PASS, ID_REG_CONFIRM] {
                    self.clear_edit(id);
                }
                if res.msg_key == "confirm_email" {
                    let text = t(&lang, "err.confirm_email");
                    self.set_status(&text, false);
                    self.navigate("#/account");
                } else {
                    let name = self.state.me().map(display_name).unwrap_or_default();
                    let text = tf(&lang, "status.signed_in", &[&name]);
                    self.set_status(&text, false);
                    self.navigate("#/");
                }
            }
            "logout" => {
                self.token.clear();
                let text = t(&lang, "status.signed_out");
                self.set_status(&text, false);
                self.navigate("#/");
            }
            _ => {
                if !res.msg_key.is_empty() {
                    let key = if res.msg_key.contains('.') {
                        res.msg_key.clone()
                    } else {
                        format!("status.{}", res.msg_key)
                    };
                    let text = if res.flash_arg.is_empty() {
                        t(&lang, &key)
                    } else {
                        tf(&lang, &key, &[&res.flash_arg])
                    };
                    self.set_status(&text, false);
                } else {
                    let text = t(&lang, "status.loaded");
                    self.set_status(&text, false);
                }
                match kind {
                    "post" => self.clear_edit(ID_POST_EDIT),
                    "comment" => self.clear_edit(ID_COMMENT_EDIT),
                    "message" => self.clear_edit(ID_MSG_TEXT),
                    _ => {}
                }
            }
        }
        self.scroll_max = 0;
        self.repaint();
    }

    pub fn navigate(&mut self, route: &str) {
        let active = self.active;
        self.tabs[active].go(route);
        self.after_navigate();
    }

    pub fn after_navigate(&mut self) {
        let route = self.active_tab().route.clone();
        unsafe {
            let w = wide(&format!("trilora://app{}", route));
            SetWindowTextW(self.addr_h, w.as_ptr());
        }
        let loc = Loc::parse(&route);
        if loc.path == "/messages" {
            let to = loc.get("to").to_string();
            if !to.is_empty() {
                self.set_edit_text(ID_MSG_TO, &to);
            }
        }
        self.scroll_max = 0;
        self.repaint();
    }

    pub fn go_back(&mut self) {
        let active = self.active;
        if self.tabs[active].back() {
            self.after_navigate();
        }
    }

    pub fn go_forward(&mut self) {
        let active = self.active;
        if self.tabs[active].forward() {
            self.after_navigate();
        }
    }

    pub fn reload(&mut self) {
        let active = self.active;
        self.tabs[active].reload();
        let tok = self.token.clone();
        self.start_job(Job::new("refresh", &tok));
    }

    pub fn new_tab(&mut self) {
        if self.tabs.len() >= 8 {
            return;
        }
        self.tabs.push(Tab::new("#/"));
        self.active = self.tabs.len() - 1;
        self.after_navigate();
    }

    pub fn close_tab(&mut self, index: usize) {
        if index >= self.tabs.len() {
            return;
        }
        if self.tabs.len() == 1 {
            self.tabs[0] = Tab::new("#/");
            self.active = 0;
        } else {
            self.tabs.remove(index);
            if index < self.active {
                self.active -= 1;
            }
            if self.active >= self.tabs.len() {
                self.active = self.tabs.len() - 1;
            }
        }
        self.after_navigate();
    }

    pub fn scroll_by(&mut self, delta: i32) {
        let v = self.active_tab().scroll + delta;
        self.set_scroll(v);
    }

    pub fn set_scroll(&mut self, v: i32) {
        let v = v.max(0).min(self.scroll_max);
        let active = self.active;
        if self.tabs[active].scroll != v {
            self.tabs[active].scroll = v;
            self.repaint();
        }
    }

    pub fn clamp_scroll(&mut self) {
        let active = self.active;
        let s = self.tabs[active].scroll;
        self.tabs[active].scroll = s.max(0).min(self.scroll_max);
    }

    pub fn on_command(&mut self, id: i32) {
        let lang = self.lang();
        if id >= 40100 && id < 40100 + BOOKMARKS.len() as i32 {
            let route = BOOKMARKS[(id - 40100) as usize].1;
            self.navigate(route);
            return;
        }
        match id {
            ID_BTN_BACK => self.go_back(),
            ID_BTN_FWD => self.go_forward(),
            ID_BTN_RELOAD => self.reload(),
            ID_BTN_HOME => self.navigate("#/"),
            ID_BTN_GO => self.submit_address(),
            ID_BTN_SEARCH => self.submit_search(),
            40001 => self.new_tab(),
            40002 => {
                let active = self.active;
                self.close_tab(active);
            }
            40003 | 40040 => self.navigate("#/account"),
            40004 | 40041 => self.act("logout"),
            40005 => unsafe {
                DestroyWindow(self.hwnd);
            },
            40010 => {
                let route = self.active_tab().route.clone();
                copy_clipboard(&route);
                self.set_status(&route, false);
                self.repaint();
            }
            40011 => self.focus_control(self.search_h),
            40020 => self.reload(),
            40021 => self.go_back(),
            40022 => self.go_forward(),
            40023 => self.navigate("#/"),
            40030 => {
                self.settings.theme = "light".into();
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&lang, "status.theme");
                self.set_status(&text, false);
                self.repaint();
            }
            40031 => {
                self.settings.theme = "dark".into();
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&lang, "status.theme");
                self.set_status(&text, false);
                self.repaint();
            }
            40032 => {
                self.settings.theme = "system".into();
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&lang, "status.theme");
                self.set_status(&text, false);
                self.repaint();
            }
            40034 => {
                self.settings.lang = "en".into();
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&self.lang(), "status.lang");
                self.set_status(&text, false);
                self.repaint();
            }
            40035 => {
                self.settings.lang = "ro".into();
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&self.lang(), "status.lang");
                self.set_status(&text, false);
                self.repaint();
            }
            40042 => {
                let base = std::env::var("APPDATA").unwrap_or_else(|_| ".".into());
                open_url(&format!("{}\\TRILORA", base));
            }
            40043 => open_url(SITE_URL),
            40050 => self.navigate("#/faq"),
            40051 => self.navigate("#/downloads"),
            40052 => self.navigate("#/rules"),
            40053 => self.navigate("#/about"),
            _ => {}
        }
    }

    pub fn submit_address(&mut self) {
        let raw = self.control_text(self.addr_h);
        let (kind, value) = normalize_address(&raw);
        match kind.as_str() {
            "route" => self.navigate(&value),
            "url" => {
                open_url(&value);
                let ready = t(&self.lang(), "status.ready");
                self.set_status(&ready, false);
                self.repaint();
            }
            _ => {
                self.search_query = value;
                self.navigate("#/search");
            }
        }
    }

    pub fn submit_search(&mut self) {
        let q = self.control_text(self.search_h).trim().to_string();
        if q.is_empty() {
            self.focus_control(self.search_h);
            return;
        }
        self.search_query = q;
        self.navigate("#/search");
    }

    pub fn act(&mut self, cmd: &str) {
        let (name, arg) = match cmd.split_once(':') {
            Some((n, a)) => (n, a),
            None => (cmd, ""),
        };
        let signed_in = !self.token.is_empty();
        let need_signin = |app: &mut App| -> bool {
            if !signed_in {
                let text = t(&app.lang(), "err.signin");
                app.set_status(&text, true);
                app.repaint();
                return false;
            }
            true
        };
        match name {
            "signin" => {
                let mut j = Job::new("login", "");
                j.a = self.edit_text(ID_LOGIN_ID);
                j.b = self.edit_text(ID_LOGIN_PASS);
                self.start_job(j);
            }
            "register" => {
                let mut j = Job::new("register", "");
                j.a = self.edit_text(ID_REG_USER);
                j.b = self.edit_text(ID_REG_NAME);
                j.c = self.edit_text(ID_REG_EMAIL);
                j.d = self.edit_text(ID_REG_PASS);
                j.e = self.edit_text(ID_REG_CONFIRM);
                self.start_job(j);
            }
            "logout" => {
                if signed_in {
                    let tok = self.token.clone();
                    self.start_job(Job::new("logout", &tok));
                }
            }
            "post" => {
                if need_signin(self) {
                    let mut j = Job::new("post", &self.token.clone());
                    j.a = self.edit_text(ID_POST_EDIT);
                    self.start_job(j);
                }
            }
            "like_post" | "like_media" => {
                if need_signin(self) {
                    let mut j = Job::new(name, &self.token.clone());
                    j.id = arg.to_string();
                    self.start_job(j);
                }
            }
            "comment" => {
                if need_signin(self) {
                    let mut j = Job::new("comment", &self.token.clone());
                    j.id = arg.to_string();
                    j.a = self.edit_text(ID_COMMENT_EDIT);
                    self.start_job(j);
                }
            }
            "follow" | "unfollow" => {
                if need_signin(self) {
                    let mut j = Job::new(name, &self.token.clone());
                    j.a = arg.to_string();
                    self.start_job(j);
                }
            }
            "join" | "leave" => {
                if need_signin(self) {
                    let mut j = Job::new(name, &self.token.clone());
                    j.id = arg.to_string();
                    self.start_job(j);
                }
            }
            "message" => {
                if need_signin(self) {
                    let mut j = Job::new("message", &self.token.clone());
                    j.a = self.edit_text(ID_MSG_TO);
                    j.b = self.edit_text(ID_MSG_TEXT);
                    self.start_job(j);
                }
            }
            "mark_read" => {
                if need_signin(self) {
                    let mut j = Job::new("mark_read", &self.token.clone());
                    j.a = arg.to_string();
                    self.start_job(j);
                }
            }
            "mark_all" => {
                if need_signin(self) {
                    let tok = self.token.clone();
                    self.start_job(Job::new("mark_all", &tok));
                }
            }
            "refresh" => {
                let tok = self.token.clone();
                self.start_job(Job::new("refresh", &tok));
            }
            "newtab" => self.new_tab(),
            "closetab" => {
                if let Ok(i) = arg.parse::<usize>() {
                    self.close_tab(i);
                }
            }
            "selecttab" => {
                if let Ok(i) = arg.parse::<usize>() {
                    if i < self.tabs.len() {
                        self.active = i;
                        self.after_navigate();
                    }
                }
            }
            "lang_toggle" => {
                self.settings.lang = if self.lang() == "ro" { "en".into() } else { "ro".into() };
                save_settings(&self.settings);
                self.install_menu();
                let text = t(&self.lang(), "status.lang");
                self.set_status(&text, false);
                self.repaint();
            }
            "theme_cycle" => {
                self.settings.theme = match self.settings.theme.as_str() {
                    "light" => "dark".into(),
                    "dark" => "system".into(),
                    _ => "light".into(),
                };
                save_settings(&self.settings);
                let text = t(&self.lang(), "status.theme");
                self.set_status(&text, false);
                self.repaint();
            }
            _ => {}
        }
    }

    pub fn on_click(&mut self, x: i32, y: i32) {
        let mut action: Option<String> = None;
        for (r, act) in self.regions.iter().rev() {
            if x >= r.left && x < r.right && y >= r.top && y < r.bottom {
                action = Some(act.clone());
                break;
            }
        }
        if let Some(act) = action {
            unsafe {
                SetFocus(self.hwnd);
            }
            self.dispatch(&act);
        }
    }

    pub fn dispatch(&mut self, action: &str) {
        if let Some(route) = action.strip_prefix("nav:") {
            self.navigate(route);
        } else if let Some(url) = action.strip_prefix("ext:") {
            open_url(url);
            let ready = t(&self.lang(), "status.ready");
            self.set_status(&ready, false);
            self.repaint();
        } else if let Some(cmd) = action.strip_prefix("act:") {
            self.act(cmd);
        }
    }

    pub fn current_media_id(&self) -> String {
        let loc = Loc::parse(&self.active_tab().route);
        if loc.path == "/media" {
            loc.seg(1).to_string()
        } else {
            String::new()
        }
    }

    pub fn on_enter(&mut self, focus: HWND) -> bool {
        if focus == self.addr_h {
            self.submit_address();
            return true;
        }
        if focus == self.search_h {
            self.submit_search();
            return true;
        }
        let get = |app: &App, id: i32| -> HWND { *app.edits.get(&id).unwrap_or(&0) };
        if focus == get(self, ID_LOGIN_ID) || focus == get(self, ID_LOGIN_PASS) {
            self.act("signin");
            return true;
        }
        if focus == get(self, ID_REG_USER)
            || focus == get(self, ID_REG_NAME)
            || focus == get(self, ID_REG_EMAIL)
            || focus == get(self, ID_REG_PASS)
            || focus == get(self, ID_REG_CONFIRM)
        {
            self.act("register");
            return true;
        }
        if focus == get(self, ID_POST_EDIT) {
            self.act("post");
            return true;
        }
        if focus == get(self, ID_COMMENT_EDIT) {
            let m = self.current_media_id();
            if !m.is_empty() {
                self.act(&format!("comment:{}", m));
            }
            return true;
        }
        if focus == get(self, ID_MSG_TEXT) {
            self.act("message");
            return true;
        }
        if focus == get(self, ID_MSG_TO) {
            self.focus_control(get(self, ID_MSG_TEXT));
            return true;
        }
        false
    }
}

unsafe extern "system" fn wnd_proc(hwnd: HWND, msg: u32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    match msg {
        WM_CREATE => {
            let a = app();
            a.hwnd = hwnd;
            a.create_controls();
            a.install_menu();
            let loading = t(&a.lang(), "status.loading");
            a.set_status(&loading, false);
            a.start_job(Job::new("state", ""));
            SetTimer(hwnd, 1, 150, null());
            0
        }
        WM_SIZE => {
            let a = app();
            a.layout();
            a.repaint();
            0
        }
        WM_PAINT => {
            let a = app();
            a.paint(hwnd);
            0
        }
        WM_ERASEBKGND => 1,
        WM_CLOSE => {
            DestroyWindow(hwnd);
            0
        }
        WM_DESTROY => {
            KillTimer(hwnd, 1);
            let a = app();
            save_settings(&a.settings);
            PostQuitMessage(0);
            0
        }
        WM_COMMAND => {
            let id = (wparam & 0xffff) as i32;
            let a = app();
            a.on_command(id);
            0
        }
        WM_LBUTTONDOWN => {
            let x = (lparam & 0xffff) as i16 as i32;
            let y = ((lparam >> 16) & 0xffff) as i16 as i32;
            let a = app();
            a.on_click(x, y);
            0
        }
        WM_MOUSEWHEEL => {
            let delta = ((wparam >> 16) & 0xffff) as i16 as i32;
            let a = app();
            a.scroll_by(-delta / 120 * 64);
            0
        }
        WM_KEYDOWN => {
            let a = app();
            let page = a.client_h - CONTENT_Y - STATUS_H - 60;
            match wparam as i32 {
                0x21 => a.scroll_by(-page),
                0x22 => a.scroll_by(page),
                0x24 => a.set_scroll(0),
                0x23 => {
                    let m = a.scroll_max;
                    a.set_scroll(m);
                }
                0x74 => a.reload(),
                _ => {}
            }
            0
        }
        WM_TIMER => {
            let a = app();
            a.drain_results();
            0
        }
        _ => DefWindowProcW(hwnd, msg, wparam, lparam),
    }
}

pub fn run() {
    unsafe {
        let boxed = Box::new(App::new());
        APP_PTR = Box::into_raw(boxed);
    }
    let h_instance = unsafe { GetModuleHandleW(null()) };
    let class_name = wide("TriloraModernWindow");
    let wc = WndClassExW {
        cb_size: std::mem::size_of::<WndClassExW>() as u32,
        style: 0x0003,
        lpfn_wnd_proc: wnd_proc as usize,
        cb_cls_extra: 0,
        cb_wnd_extra: 0,
        h_instance,
        h_icon: unsafe { LoadIconW(0, 32512 as *const u16) },
        h_cursor: unsafe { LoadCursorW(0, 32512 as *const u16) },
        hbr_background: 0,
        lpsz_menu_name: null(),
        lpsz_class_name: class_name.as_ptr(),
        h_icon_sm: 0,
    };
    if unsafe { RegisterClassExW(&wc) } == 0 {
        msg_box("TRILORA", "Could not register the window class.", MB_OK | MB_ICONERROR);
        return;
    }
    let title = wide(&format!(
        "TRILORA Desktop {} — Windows 10/11 Edition",
        APP_VERSION
    ));
    let hwnd = unsafe {
        CreateWindowExW(
            0,
            class_name.as_ptr(),
            title.as_ptr(),
            0x00CF_0000,
            0x8000_0000u32 as i32,
            0x8000_0000u32 as i32,
            1100,
            760,
            0,
            0,
            h_instance,
            null_mut(),
        )
    };
    if hwnd == 0 {
        msg_box("TRILORA", "Could not create the main window.", MB_OK | MB_ICONERROR);
        return;
    }
    unsafe {
        let a = app();
        a.hwnd = hwnd;
        ShowWindow(hwnd, SW_SHOW);
        UpdateWindow(hwnd);
        SetForegroundWindow(hwnd);

        let mut msg: Msg = std::mem::zeroed();
        loop {
            let r = GetMessageW(&mut msg, 0, 0, 0);
            if r <= 0 {
                break;
            }
            if msg.message == WM_KEYDOWN && msg.w_param == 0x0D {
                let focus = GetFocus();
                if focus != 0 {
                    let a = app();
                    if a.on_enter(focus) {
                        continue;
                    }
                }
            }
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }
}

