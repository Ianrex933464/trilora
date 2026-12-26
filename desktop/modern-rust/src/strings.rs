// Shared EN/RO UI strings, loaded from desktop/shared-api/ui-strings.json.
use serde_json::Value;
use std::collections::HashMap;
use std::sync::OnceLock;

static MAP: OnceLock<HashMap<String, [String; 2]>> = OnceLock::new();

fn map() -> &'static HashMap<String, [String; 2]> {
    MAP.get_or_init(|| {
        serde_json::from_str::<HashMap<String, [String; 2]>>(include_str!(
            "../../shared-api/ui-strings.json"
        ))
        .unwrap_or_default()
    })
}

pub fn t(lang: &str, key: &str) -> String {
    match map().get(key) {
        Some(v) => v[if lang == "ro" { 1 } else { 0 }].clone(),
        None => key.to_string(),
    }
}

pub fn tf(lang: &str, key: &str, args: &[&str]) -> String {
    let mut s = t(lang, key);
    for a in args {
        s = s.replacen("%s", a, 1);
    }
    s
}

pub fn has_key(key: &str) -> bool {
    map().contains_key(key)
}

/// Turns an API error key + raw message into localized text.
pub fn error_text(lang: &str, key: &str, msg: &str) -> String {
    if key == "server" {
        return tf(lang, "err.server", &[msg]);
    }
    if !key.is_empty() {
        let k = format!("err.{}", key);
        if map().contains_key(&k) {
            return t(lang, &k);
        }
    }
    if !msg.is_empty() {
        return msg.to_string();
    }
    t(lang, "err.generic")
}

pub fn faq_entries(lang: &str) -> Vec<(&'static str, &'static str)> {
    if lang == "ro" {
        vec![
            (
                "Ce este TRILORA?",
                "TRILORA este o rețea socială pentru a împărtăși videoclipuri, muzică, imagini și postări cu prietenii.",
            ),
            (
                "Am nevoie de cont?",
                "Poți naviga fără cont. Autentifică-te pentru a publica, aprecia, comenta, urmări membri și trimite mesaje.",
            ),
            (
                "Ce versiuni de Windows sunt acceptate?",
                "Versiunea Go este pentru Windows 7 SP1, 8 și 8.1 (32 și 64 biți). Versiunea Rust este pentru Windows 10 și 11 (64 biți).",
            ),
            (
                "Aplicația desktop folosește un motor de browser?",
                "Nu. TRILORA Desktop își desenează interfața clasică de browser cu controale native Windows și comunică direct cu serverul TRILORA.",
            ),
            (
                "De ce paginile arată diferit față de site?",
                "Aplicația desktop redă paginile TRILORA într-un stil nativ de browser din 2009, ca să ruleze pe Windows 7 fără WebView2.",
            ),
        ]
    } else {
        vec![
            (
                "What is TRILORA?",
                "TRILORA is a social network for sharing videos, music, images and posts with friends.",
            ),
            (
                "Do I need an account?",
                "You can browse without an account. Sign in to post, like, comment, follow members and send messages.",
            ),
            (
                "Which Windows versions are supported?",
                "The Go build is for Windows 7 SP1, 8 and 8.1 (32-bit and 64-bit). The Rust build is for Windows 10 and 11 (64-bit).",
            ),
            (
                "Does the desktop app use a browser engine?",
                "No. TRILORA Desktop draws its classic browser interface with native Windows controls and talks directly to the TRILORA server.",
            ),
            (
                "Why do pages look different from the website?",
                "The desktop app renders TRILORA pages in a native 2009 browser style so it can run on Windows 7 without WebView2.",
            ),
        ]
    }
}

pub fn rules(lang: &str) -> Vec<&'static str> {
    if lang == "ro" {
        vec![
            "Fii respectuos. Fără insulte, amenințări sau hărțuire.",
            "Publică doar conținut pe care ai dreptul să îl distribui.",
            "Fără spam, înșelătorii sau linkuri periculoase.",
            "Fără conținut pentru adulți, violență sau ură.",
            "Raportează problemele echipei TRILORA.",
            "Protejează-ți parola și nu o împărtăși nimănui.",
        ]
    } else {
        vec![
            "Be respectful. No insults, threats or harassment.",
            "Post only content that you have the right to share.",
            "No spam, scams or dangerous links.",
            "No adult content, violence or hate.",
            "Report problems to the TRILORA team.",
            "Protect your password and never share it.",
        ]
    }
}

pub fn downloads() -> Vec<(&'static str, &'static str)> {
    vec![
        ("downloads.setup", "TRILORA-Setup.exe"),
        ("downloads.win7x86", "TRILORA-Windows7-x86.exe"),
        ("downloads.win7x64", "TRILORA-Windows7-x64.exe"),
        ("downloads.win10", "TRILORA-Windows10-11-x64.exe"),
    ]
}

// Keep serde_json linked for the shared JSON table in host test builds too.
#[allow(dead_code)]
fn _touch(_: &Value) {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strings_are_complete() {
        let m = map();
        assert!(m.len() > 100, "expected the full shared string table");
        for (k, v) in m.iter() {
            assert!(!v[0].trim().is_empty(), "missing EN for {k}");
            assert!(!v[1].trim().is_empty(), "missing RO for {k}");
        }
        assert_eq!(t("ro", "menu.file"), "Fișier");
        assert_eq!(tf("en", "status.signed_in", &["Ana"]), "Welcome, Ana!");
    }

    #[test]
    fn errors_are_localized() {
        assert_eq!(
            error_text("ro", "network", ""),
            "Eroare de rețea. Verifică conexiunea la internet."
        );
        assert_eq!(error_text("en", "server", "500"), "Server error (500).");
        assert_eq!(error_text("en", "", "Profile not found."), "Profile not found.");
    }
}
