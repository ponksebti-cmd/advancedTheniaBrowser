//! Thenia's Rust + Tauri v2 backend.
//!
//! React invokes the commands registered in `run()` to create, navigate, position,
//! hide, reload, and close native child webviews. This module also validates
//! untrusted frontend input and emits page-title, page-load, and download events.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{collections::HashSet, time::Duration};
use tauri::{
    Emitter, LogicalPosition, LogicalSize, Manager, WebviewUrl, Window,
    webview::{DownloadEvent, WebviewBuilder},
};
use url::Url;

const WEBVIEW_PREFIX: &str = "browser-";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ViewBounds {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PageLoadEvent {
    label: String,
    url: String,
    status: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TitleChangedEvent {
    label: String,
    title: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct DownloadEventPayload {
    label: String,
    url: String,
    filename: String,
    status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    path: Option<String>,
}

fn parse_web_url(value: &str) -> Result<Url, String> {
    let url = Url::parse(value).map_err(|_| "invalid_web_address".to_string())?;
    if url.scheme() != "https" && url.scheme() != "http" {
        return Err("unsupported_web_scheme".to_string());
    }
    if url.host_str().is_none() {
        return Err("missing_web_host".to_string());
    }
    Ok(url)
}

fn validate_label(label: &str) -> Result<(), String> {
    let valid = label.starts_with(WEBVIEW_PREFIX)
        && label.len() <= 100
        && label
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | ':' | '/'));
    if valid {
        Ok(())
    } else {
        Err("invalid_view_label".to_string())
    }
}

fn validate_bounds(bounds: &ViewBounds) -> Result<(), String> {
    if [bounds.x, bounds.y, bounds.width, bounds.height]
        .iter()
        .all(|value| value.is_finite())
        && bounds.width > 0.0
        && bounds.height > 0.0
    {
        Ok(())
    } else {
        Err("invalid_view_bounds".to_string())
    }
}

fn filename_from_url(url: &Url) -> String {
    url.path_segments()
        .and_then(|segments| segments.filter(|segment| !segment.is_empty()).last())
        .unwrap_or("download")
        .to_string()
}

fn apply_bounds(view: &tauri::Webview, bounds: &ViewBounds) -> Result<(), String> {
    view.set_position(LogicalPosition::new(bounds.x, bounds.y))
        .map_err(|error| error.to_string())?;
    view.set_size(LogicalSize::new(bounds.width, bounds.height))
        .map_err(|error| error.to_string())
}

fn hide_other_views(window: &Window, except: Option<&str>) {
    for view in window.webviews() {
        let label = view.label();
        if label.starts_with(WEBVIEW_PREFIX) && Some(label) != except {
            let _ = view.hide();
        }
    }
}

#[tauri::command]
async fn create_browser_view(
    window: Window,
    label: String,
    url: String,
    bounds: ViewBounds,
    incognito: bool,
    navigate: bool,
) -> Result<(), String> {
    validate_label(&label)?;
    validate_bounds(&bounds)?;
    let parsed_url = parse_web_url(&url)?;

    hide_other_views(&window, Some(&label));

    if let Some(view) = window.get_webview(&label) {
        apply_bounds(&view, &bounds)?;
        // Showing an existing tab must not undo redirects or in-page navigation.
        // Only an explicit address/history change should navigate the view.
        if navigate {
            view.navigate(parsed_url)
                .map_err(|error| error.to_string())?;
        }
        view.show().map_err(|error| error.to_string())?;
        let _ = view.set_focus();
        return Ok(());
    }

    let page_label = label.clone();
    let title_label = label.clone();
    let download_label = label.clone();
    let builder = WebviewBuilder::new(&label, WebviewUrl::External(parsed_url))
        .incognito(incognito)
        .on_download(move |view, event| {
            let (url, filename, status, path) = match event {
                DownloadEvent::Requested { url, destination } => {
                    let filename = destination
                        .file_name()
                        .and_then(|name| name.to_str())
                        .map(|name| name.to_string())
                        .unwrap_or_else(|| filename_from_url(&url));
                    (url.to_string(), filename, "started".to_string(), None)
                }
                DownloadEvent::Finished { url, path, success } => {
                    let filename = path
                        .as_ref()
                        .and_then(|path| path.file_name())
                        .and_then(|name| name.to_str())
                        .map(|name| name.to_string())
                        .unwrap_or_else(|| filename_from_url(&url));
                    let saved_path = path.map(|path| path.to_string_lossy().into_owned());
                    (
                        url.to_string(),
                        filename,
                        (if success { "complete" } else { "failed" }).to_string(),
                        saved_path,
                    )
                }
                _ => return true,
            };
            let event = DownloadEventPayload {
                label: download_label.clone(),
                url,
                filename,
                status,
                path,
            };
            let _ = view.app_handle().emit("thenia://download", event);
            true
        })
        .on_page_load(move |view, payload| {
            let event = PageLoadEvent {
                label: page_label.clone(),
                url: payload.url().to_string(),
                status: format!("{:?}", payload.event()).to_lowercase(),
            };
            let _ = view.app_handle().emit("thenia://page-load", event);
        })
        .on_document_title_changed(move |view, title| {
            let event = TitleChangedEvent {
                label: title_label.clone(),
                title,
            };
            let _ = view.app_handle().emit("thenia://title-changed", event);
        });

    let view = window
        .add_child(
            builder,
            LogicalPosition::new(bounds.x, bounds.y),
            LogicalSize::new(bounds.width, bounds.height),
        )
        .map_err(|error| error.to_string())?;
    view.show().map_err(|error| error.to_string())?;
    let _ = view.set_focus();
    Ok(())
}

#[tauri::command]
async fn navigate_browser_view(window: Window, label: String, url: String) -> Result<(), String> {
    validate_label(&label)?;
    let url = parse_web_url(&url)?;
    let view = window
        .get_webview(&label)
        .ok_or_else(|| "browser_view_not_found".to_string())?;
    view.navigate(url).map_err(|error| error.to_string())
}

#[tauri::command]
async fn reload_browser_view(window: Window, label: String) -> Result<(), String> {
    validate_label(&label)?;
    let view = window
        .get_webview(&label)
        .ok_or_else(|| "browser_view_not_found".to_string())?;
    view.reload().map_err(|error| error.to_string())
}

#[tauri::command]
async fn set_browser_view_bounds(
    window: Window,
    label: String,
    bounds: ViewBounds,
) -> Result<(), String> {
    validate_label(&label)?;
    validate_bounds(&bounds)?;
    let view = window
        .get_webview(&label)
        .ok_or_else(|| "browser_view_not_found".to_string())?;
    apply_bounds(&view, &bounds)
}

#[tauri::command]
async fn set_browser_view_visible(
    window: Window,
    label: String,
    visible: bool,
) -> Result<(), String> {
    validate_label(&label)?;
    let view = window
        .get_webview(&label)
        .ok_or_else(|| "browser_view_not_found".to_string())?;
    if visible {
        hide_other_views(&window, Some(&label));
        view.show().map_err(|error| error.to_string())?;
        let _ = view.set_focus();
    } else {
        view.hide().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn hide_browser_views(window: Window) -> Result<(), String> {
    hide_other_views(&window, None);
    Ok(())
}

#[tauri::command]
async fn close_browser_view(window: Window, label: String) -> Result<(), String> {
    validate_label(&label)?;
    if let Some(view) = window.get_webview(&label) {
        view.close().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn clear_browser_data(window: Window) -> Result<(), String> {
    for view in window.webviews() {
        if view.label().starts_with(WEBVIEW_PREFIX) {
            view.clear_all_browsing_data()
                .map_err(|error| error.to_string())?;
        }
    }
    Ok(())
}

fn parse_suggestions(value: &Value) -> Vec<String> {
    let candidates: &[Value] = match value {
        Value::Array(values) => values
            .get(1)
            .and_then(Value::as_array)
            .map(Vec::as_slice)
            .unwrap_or(values),
        Value::Object(values) => values
            .get("results")
            .and_then(Value::as_array)
            .or_else(|| values.get("suggestions").and_then(Value::as_array))
            .map(Vec::as_slice)
            .unwrap_or(&[]),
        _ => &[],
    };
    let mut seen = HashSet::new();
    let mut suggestions = Vec::new();
    for candidate in candidates {
        let text = candidate.as_str().or_else(|| {
            candidate
                .get("query")
                .or_else(|| candidate.get("phrase"))
                .and_then(Value::as_str)
        });
        let Some(text) = text else { continue };
        let cleaned: String = text
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
            .chars()
            .take(200)
            .collect();
        if cleaned.is_empty() || !seen.insert(cleaned.to_lowercase()) {
            continue;
        }
        suggestions.push(cleaned);
        if suggestions.len() == 6 {
            break;
        }
    }
    suggestions
}

#[tauri::command]
async fn search_suggestions(engine: String, query: String) -> Result<Vec<String>, String> {
    let query = query.trim();
    if query.is_empty() || query.chars().count() > 200 {
        return Err("invalid_suggestion_query".to_string());
    }
    let mut url = match engine.as_str() {
        "duckduckgo" => Url::parse("https://duckduckgo.com/ac/"),
        "google" => Url::parse("https://suggestqueries.google.com/complete/search"),
        "bing" => Url::parse("https://www.bing.com/osjson.aspx"),
        // The official Brave API needs a private subscription token. This
        // credential-free web endpoint is best-effort; failure falls back to
        // the local suggestions already rendered by the frontend.
        "brave" => Url::parse("https://search.brave.com/api/suggest"),
        _ => return Err("unsupported_suggestion_engine".to_string()),
    }
    .map_err(|_| "invalid_suggestion_provider".to_string())?;
    {
        let mut pairs = url.query_pairs_mut();
        match engine.as_str() {
            "duckduckgo" => {
                pairs.append_pair("type", "list");
                pairs.append_pair("q", query);
            }
            "google" => {
                pairs.append_pair("client", "firefox");
                pairs.append_pair("q", query);
            }
            "bing" => {
                pairs.append_pair("query", query);
            }
            _ => {
                pairs.append_pair("q", query);
            }
        }
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(4))
        .user_agent(concat!("Thenia/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|error| error.to_string())?;
    let response = client
        .get(url)
        .header(reqwest::header::ACCEPT, "application/json")
        .send()
        .await
        .map_err(|error| error.to_string())?;
    if !response.status().is_success() {
        return Err("suggestion_provider_unavailable".to_string());
    }
    let payload = response
        .json::<Value>()
        .await
        .map_err(|error| error.to_string())?;
    Ok(parse_suggestions(&payload))
}

#[tauri::command]
fn app_info() -> serde_json::Value {
    serde_json::json!({
        "name": "Thenia",
        "version": env!("CARGO_PKG_VERSION"),
        "engine": "Tauri v2 native webview",
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            create_browser_view,
            navigate_browser_view,
            reload_browser_view,
            set_browser_view_bounds,
            set_browser_view_visible,
            hide_browser_views,
            close_browser_view,
            clear_browser_data,
            search_suggestions,
            app_info,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Thenia");
}
