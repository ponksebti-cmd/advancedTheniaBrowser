#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! Native executable entry point for Thenia.
//! The React interface lives in `src/`; Tauri commands and native webviews are
//! implemented in `src-tauri/src/lib.rs` and started here through `thenia_lib::run()`.

fn main() {
    thenia_lib::run()
}
