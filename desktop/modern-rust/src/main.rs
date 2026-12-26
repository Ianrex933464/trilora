#![cfg_attr(windows, windows_subsystem = "windows")]

mod state;
mod strings;

#[cfg(windows)]
mod api;
#[cfg(windows)]
mod pages;
#[cfg(windows)]
mod platform;
#[cfg(windows)]
mod ui;

#[cfg(windows)]
fn main() {
    platform::run();
}

#[cfg(not(windows))]
fn main() {}
