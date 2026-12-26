// TRILORA API client for Windows 10/11 (WinHTTP, TLS 1.2).
use crate::state::State;
use serde_json::{json, Value};
use std::ffi::c_void;
use std::ptr::{null, null_mut};

pub const HOST: &str = "gsgtjmlaaegvapowklgz.supabase.co";
pub const API_KEY: &str = "sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0";
pub const APP_VERSION: &str = "2.0.0";
pub const SITE_URL: &str = "https://ianrex933464.github.io/trilora-social/";
pub const DOWNLOAD_BASE: &str = "https://ianrex933464.github.io/trilora-social/downloads/windows/";
const USER_AGENT: &str = "TRILORA-Desktop/2.0.0 (Rust; Windows 10/11)";

const WINHTTP_ACCESS_TYPE_DEFAULT_PROXY: u32 = 0;
const WINHTTP_FLAG_SECURE: u32 = 0x0080_0000;
const WINHTTP_OPTION_SECURE_PROTOCOLS: u32 = 84;
const WINHTTP_QUERY_STATUS_CODE_NUMBER: u32 = 0x2000_0013;
const WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2: u32 = 0x0000_0800;

type HINTERNET = *mut c_void;

#[link(name = "winhttp")]
unsafe extern "system" {
    fn WinHttpOpen(
        psz_agent_w: *const u16,
        dw_access_type: u32,
        psz_proxy_w: *const u16,
        psz_proxy_bypass_w: *const u16,
        dw_flags: u32,
    ) -> HINTERNET;
    fn WinHttpConnect(
        h_session: HINTERNET,
        pswz_server_name: *const u16,
        n_server_port: u16,
        dw_reserved: u32,
    ) -> HINTERNET;
    fn WinHttpOpenRequest(
        h_connect: HINTERNET,
        pwsz_verb: *const u16,
        pwsz_object_name: *const u16,
        pwsz_version: *const u16,
        pwsz_referrer: *const u16,
        ppwsz_accept_types: *const *const u16,
        dw_flags: u32,
    ) -> HINTERNET;
    fn WinHttpSetTimeouts(
        h_internet: HINTERNET,
        n_resolve_timeout: i32,
        n_connect_timeout: i32,
        n_send_timeout: i32,
        n_receive_timeout: i32,
    ) -> i32;
    fn WinHttpSetOption(
        h_internet: HINTERNET,
        dw_option: u32,
        lp_buffer: *mut c_void,
        dw_buffer_length: u32,
    ) -> i32;
    fn WinHttpSendRequest(
        h_request: HINTERNET,
        lpsz_headers: *const u16,
        dw_headers_length: u32,
        lp_optional: *const c_void,
        dw_optional_length: u32,
        dw_total_length: u32,
        dw_context: usize,
    ) -> i32;
    fn WinHttpReceiveResponse(h_request: HINTERNET, lp_reserved: *mut c_void) -> i32;
    fn WinHttpQueryHeaders(
        h_request: HINTERNET,
        dw_info_level: u32,
        pwsz_name: *const u16,
        lp_buffer: *mut c_void,
        lpdw_buffer_length: *mut u32,
        lpdw_index: *mut u32,
    ) -> i32;
    fn WinHttpQueryDataAvailable(h_request: HINTERNET, lpdw_number_of_bytes_available: *mut u32) -> i32;
    fn WinHttpReadData(
        h_request: HINTERNET,
        lp_buffer: *mut c_void,
        dw_number_of_bytes_to_read: u32,
        lpdw_number_of_bytes_read: *mut u32,
    ) -> i32;
    fn WinHttpCloseHandle(h_internet: HINTERNET) -> i32;
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

struct HttpHandle(HINTERNET);
impl Drop for HttpHandle {
    fn drop(&mut self) {
        if !self.0.is_null() {
            unsafe {
                WinHttpCloseHandle(self.0);
            }
        }
    }
}

#[derive(Clone, Debug)]
pub struct ApiErr {
    pub key: String,
    pub msg: String,
}

impl ApiErr {
    pub fn key(k: &str) -> ApiErr {
        ApiErr {
            key: k.to_string(),
            msg: String::new(),
        }
    }
    pub fn raw(m: impl Into<String>) -> ApiErr {
        ApiErr {
            key: String::new(),
            msg: m.into(),
        }
    }
}

fn http_request(
    method: &str,
    path: &str,
    body: Option<&str>,
    bearer: Option<&str>,
) -> Result<(u16, String), ApiErr> {
    unsafe {
        let agent = wide(USER_AGENT);
        let session = HttpHandle(WinHttpOpen(
            agent.as_ptr(),
            WINHTTP_ACCESS_TYPE_DEFAULT_PROXY,
            null(),
            null(),
            0,
        ));
        if session.0.is_null() {
            return Err(ApiErr::key("network"));
        }
        WinHttpSetTimeouts(session.0, 15000, 15000, 30000, 30000);
        let host = wide(HOST);
        let connect = HttpHandle(WinHttpConnect(session.0, host.as_ptr(), 443, 0));
        if connect.0.is_null() {
            return Err(ApiErr::key("network"));
        }
        let verb = wide(method);
        let object = wide(path);
        let request = HttpHandle(WinHttpOpenRequest(
            connect.0,
            verb.as_ptr(),
            object.as_ptr(),
            null(),
            null(),
            null(),
            WINHTTP_FLAG_SECURE,
        ));
        if request.0.is_null() {
            return Err(ApiErr::key("network"));
        }
        let mut protocols: u32 = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2;
        WinHttpSetOption(
            request.0,
            WINHTTP_OPTION_SECURE_PROTOCOLS,
            &mut protocols as *mut u32 as *mut c_void,
            4,
        );
        let mut headers = format!("Accept: application/json\r\napikey: {}\r\n", API_KEY);
        if body.is_some() {
            headers.push_str("Content-Type: application/json\r\n");
        }
        if let Some(t) = bearer {
            if !t.is_empty() {
                headers.push_str(&format!("Authorization: Bearer {}\r\n", t));
            }
        }
        let hdr = wide(&headers);
        let body_bytes = body.unwrap_or("").as_bytes();
        let body_ptr = if body_bytes.is_empty() {
            null()
        } else {
            body_bytes.as_ptr() as *const c_void
        };
        let len = body_bytes.len() as u32;
        if WinHttpSendRequest(request.0, hdr.as_ptr(), u32::MAX, body_ptr, len, len, 0) == 0 {
            return Err(ApiErr::key("network"));
        }
        if WinHttpReceiveResponse(request.0, null_mut()) == 0 {
            return Err(ApiErr::key("network"));
        }
        let mut status: u32 = 0;
        let mut status_len: u32 = 4;
        WinHttpQueryHeaders(
            request.0,
            WINHTTP_QUERY_STATUS_CODE_NUMBER,
            null(),
            &mut status as *mut u32 as *mut c_void,
            &mut status_len,
            null_mut(),
        );
        let mut response: Vec<u8> = Vec::new();
        loop {
            let mut available: u32 = 0;
            if WinHttpQueryDataAvailable(request.0, &mut available) == 0 {
                return Err(ApiErr::key("network"));
            }
            if available == 0 {
                break;
            }
            let take = available.min(1024 * 1024);
            let mut chunk = vec![0u8; take as usize];
            let mut read: u32 = 0;
            if WinHttpReadData(
                request.0,
                chunk.as_mut_ptr() as *mut c_void,
                take,
                &mut read,
            ) == 0
            {
                return Err(ApiErr::key("network"));
            }
            if read == 0 {
                break;
            }
            response.extend_from_slice(&chunk[..read as usize]);
        }
        Ok((status as u16, String::from_utf8_lossy(&response).to_string()))
    }
}

fn error_from(status: u16, text: &str) -> ApiErr {
    let value: Value = serde_json::from_str(text).unwrap_or(Value::Null);
    let mut message = String::new();
    for key in ["msg", "message", "error_description", "error"] {
        if let Some(s) = value.get(key).and_then(Value::as_str) {
            if !s.is_empty() {
                message = s.to_string();
                break;
            }
        }
    }
    let code = value.get("code").and_then(Value::as_str).unwrap_or("");
    let low = message.to_lowercase();
    if low.contains("invalid login credentials") {
        return ApiErr::key("bad_credentials");
    }
    if low.contains("user already registered") || low.contains("already been registered") {
        return ApiErr {
            key: "in_use".into(),
            msg: message,
        };
    }
    if low.contains("database error saving new user") {
        return ApiErr::key("username_taken");
    }
    if low.contains("rate limit") || low.contains("too many") || status == 429 {
        return ApiErr::key("rate_limit");
    }
    if code == "42501" || low.contains("sign in to continue") {
        return ApiErr::key("signin");
    }
    if code == "P0002" || low.contains("profile not found") {
        return ApiErr::key("profile_not_found");
    }
    if low.contains("cannot follow yourself") {
        return ApiErr::key("follow_self");
    }
    if low.contains("cannot message yourself") {
        return ApiErr::key("message_self");
    }
    if code == "P0001" && low.contains("write something") {
        return ApiErr::key("post_empty");
    }
    if code == "P0001" && low.contains("write a comment") {
        return ApiErr::key("comment_empty");
    }
    if code == "P0001" && low.contains("write a message") {
        return ApiErr::key("message_empty");
    }
    if !message.is_empty() {
        return ApiErr::raw(message);
    }
    if status != 0 {
        return ApiErr {
            key: "server".into(),
            msg: status.to_string(),
        };
    }
    ApiErr::key("generic")
}

pub fn rpc(name: &str, args: Value, token: &str) -> Result<Value, ApiErr> {
    let path = format!("/rest/v1/rpc/{}", name);
    let body = args.to_string();
    let (status, text) = http_request("POST", &path, Some(&body), Some(token))?;
    if status >= 400 {
        return Err(error_from(status, &text));
    }
    Ok(serde_json::from_str(&text).unwrap_or(Value::Null))
}

pub fn load_state(token: &str) -> Result<State, ApiErr> {
    let value = rpc("app_state", json!({}), token)?;
    if !value.is_object() {
        return Err(ApiErr::key("unexpected"));
    }
    Ok(State::from_value(&value))
}

pub fn sign_in(identifier: &str, password: &str) -> Result<String, ApiErr> {
    let identifier = identifier.trim();
    if identifier.is_empty() || password.is_empty() {
        return Err(ApiErr::key("login_fields"));
    }
    let mut email = identifier.to_string();
    if !identifier.contains('@') {
        let resolved = rpc(
            "resolve_login_email",
            json!({ "p_identifier": identifier }),
            "",
        )?;
        match resolved.as_str() {
            Some(s) if !s.is_empty() => email = s.to_string(),
            _ => return Err(ApiErr::key("bad_credentials")),
        }
    }
    let body = json!({ "email": email.to_lowercase(), "password": password }).to_string();
    let (status, text) = http_request("POST", "/auth/v1/token?grant_type=password", Some(&body), None)?;
    if status >= 400 {
        if status < 500 {
            return Err(ApiErr::key("bad_credentials"));
        }
        return Err(error_from(status, &text));
    }
    let value: Value = serde_json::from_str(&text).unwrap_or(Value::Null);
    match value.get("access_token").and_then(Value::as_str) {
        Some(t) if !t.is_empty() => Ok(t.to_string()),
        _ => Err(ApiErr::key("session")),
    }
}

/// Returns (token, confirmation_required).
pub fn register(
    username: &str,
    name: &str,
    email: &str,
    password: &str,
    confirm: &str,
) -> Result<(String, bool), ApiErr> {
    let username = username.trim().to_lowercase();
    let name = name.trim();
    let email = email.trim().to_lowercase();
    if username.is_empty() || name.is_empty() || email.is_empty() || password.is_empty() {
        return Err(ApiErr::key("fields"));
    }
    let valid_user = (3..=20).contains(&username.len())
        && username
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_');
    if !valid_user {
        return Err(ApiErr::key("username_rule"));
    }
    if !email.contains('@') || !email.contains('.') {
        return Err(ApiErr::key("email_rule"));
    }
    if password.len() < 6 {
        return Err(ApiErr::key("pass_short"));
    }
    if password != confirm {
        return Err(ApiErr::key("pass_match"));
    }
    let body = json!({
        "email": email,
        "password": password,
        "data": { "username": username, "name": name }
    })
    .to_string();
    let (status, text) = http_request("POST", "/auth/v1/signup", Some(&body), None)?;
    if status >= 400 {
        return Err(error_from(status, &text));
    }
    let value: Value = serde_json::from_str(&text).unwrap_or(Value::Null);
    match value.get("access_token").and_then(Value::as_str) {
        Some(t) if !t.is_empty() => Ok((t.to_string(), false)),
        _ => Ok((String::new(), true)),
    }
}

pub fn logout(token: &str) {
    if !token.is_empty() {
        let _ = http_request("POST", "/auth/v1/logout", Some(""), Some(token));
    }
}

pub fn add_post(token: &str, text: &str) -> Result<(), ApiErr> {
    let text = text.trim();
    if text.is_empty() {
        return Err(ApiErr::key("post_empty"));
    }
    rpc("trilora_add_post", json!({ "p_text": text }), token).map(|_| ())
}

pub fn toggle_post_like(token: &str, id: &str) -> Result<(), ApiErr> {
    rpc("trilora_toggle_post_like", json!({ "p_post_id": id }), token).map(|_| ())
}

pub fn toggle_media_like(token: &str, id: &str) -> Result<(), ApiErr> {
    rpc("trilora_toggle_media_like", json!({ "p_media_id": id }), token).map(|_| ())
}

pub fn add_comment(token: &str, media_id: &str, text: &str) -> Result<(), ApiErr> {
    let text = text.trim();
    if text.is_empty() {
        return Err(ApiErr::key("comment_empty"));
    }
    rpc(
        "trilora_add_comment",
        json!({ "p_media_id": media_id, "p_text": text }),
        token,
    )
    .map(|_| ())
}

pub fn toggle_follow(token: &str, username: &str) -> Result<(), ApiErr> {
    rpc("trilora_toggle_follow", json!({ "p_username": username }), token).map(|_| ())
}

pub fn send_message(token: &str, recipient: &str, text: &str) -> Result<(), ApiErr> {
    let recipient = recipient.trim();
    let text = text.trim();
    if recipient.is_empty() {
        return Err(ApiErr::key("recipient_required"));
    }
    if text.is_empty() {
        return Err(ApiErr::key("message_empty"));
    }
    rpc(
        "trilora_send_message",
        json!({ "p_recipient_username": recipient, "p_text": text }),
        token,
    )
    .map(|_| ())
}

pub fn mark_conversation_read(token: &str, other: &str) -> Result<(), ApiErr> {
    rpc(
        "trilora_mark_conversation_read",
        json!({ "p_other_username": other }),
        token,
    )
    .map(|_| ())
}

pub fn mark_notifications_read(token: &str) -> Result<(), ApiErr> {
    rpc("trilora_mark_notifications_read", json!({ "p_id": null }), token).map(|_| ())
}

pub fn toggle_community(token: &str, group_id: &str) -> Result<(), ApiErr> {
    rpc(
        "trilora_toggle_community",
        json!({ "p_community_id": group_id }),
        token,
    )
    .map(|_| ())
}
