# Thenia

A calm, Zen-inspired desktop browser built with **Rust**, **Tauri v2**, **React**, **Vite**, **TypeScript**, and **Tailwind CSS**.

## Localization

- **Arabic (`ar`) is the default**, with a right-to-left interface and Arabic variable fonts.
- Use the **language button in the toolbar** or **Settings → General → Language** to switch between **العربية**, **Français**, and **English**.
- French and English use left-to-right layout. Navigation, panels, dialogs, notifications, sample editorial content, and relative dates are localized.
- The choice is remembered under the `thenia:language` local-storage key and restored on the next launch.
- Translation dictionaries and locale metadata live in [`src/i18n.tsx`](src/i18n.tsx). RTL typography, icon mirroring, and logical-layout rules live in [`src/index.css`](src/index.css).

## Run the web preview

```bash
npm install
npm run dev
```

The Vite server listens on `0.0.0.0:1420`. The web preview uses an iframe for external pages; some sites refuse to be framed.

Create and check the frontend production build with:

```bash
npm run build
npm run preview
```

## Run the desktop app

Install Rust and the [Tauri v2 system dependencies](https://v2.tauri.app/start/prerequisites/), then run:

```bash
npm run tauri dev
```

Create a production desktop build with:

```bash
npm run tauri build
```

## Where the Rust code lives

The native backend is standard Tauri layout, not a mock or a JavaScript simulation:

| File | Responsibility |
| --- | --- |
| [`src-tauri/src/main.rs`](src-tauri/src/main.rs) | Native executable entry point; calls `thenia_lib::run()`. |
| [`src-tauri/src/lib.rs`](src-tauri/src/lib.rs) | Tauri builder, command registration, input validation, native child-webview lifecycle, and page/download events. |
| [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) | Rust package and Tauri v2 dependencies. The `unstable` feature enables child webviews. |
| [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json) | Desktop window, Vite development URL, frontend distribution, and bundle configuration. |
| [`src-tauri/capabilities/default.json`](src-tauri/capabilities/default.json) | Main-window permissions. |

React calls these Rust commands from [`src/App.tsx`](src/App.tsx): `create_browser_view`, `navigate_browser_view`, `reload_browser_view`, `set_browser_view_bounds`, `set_browser_view_visible`, `hide_browser_views`, `close_browser_view`, and `clear_browser_data`.

## Browser architecture

- The React window owns the interface, vertical tabs, spaces, history, bookmarks, downloads, and settings.
- The Rust backend validates URLs, labels, and bounds; embeds a native webview for each external tab below the toolbar; and handles navigation, reload, visibility, and cleanup.
- Native page-load, document-title, and download events flow back to React. Opening a modal hides the native view so it never covers the interface.
- Child webviews currently require Tauri's `unstable` Cargo feature. Native behavior must be validated on each target desktop platform.
- In a normal browser, the same interface uses an iframe fallback so the UI remains explorable during development.

## Shortcuts

- `Ctrl/Cmd + T` — new tab
- `Ctrl/Cmd + W` — close tab
- `Ctrl/Cmd + L` — focus address bar
- `Ctrl/Cmd + K` — command menu
- `Ctrl/Cmd + Shift + B` — bookmarks
- `Ctrl/Cmd + H` — history
- `Ctrl/Cmd + ,` — settings
- `Escape` — close the current panel or menu

Thenia stores interface preferences and browsing history locally in your browser profile. Private tabs request an incognito native webview and are not written to Thenia's local history.
