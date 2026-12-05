//! Spindwin native shell.
//!
//! Desktop: keeps a list of upcoming reminders (sent by the web UI) and fires them as
//! system notifications from a background thread, so nudges still arrive while the
//! window is hidden in the tray. Closing the window hides it to the tray instead of
//! quitting. Deep links (`spindwin://...`) are forwarded to the running instance.
//!
//! Android: reminders are scheduled with the OS by the notification plugin from the
//! web UI, so the Rust side only wires plugins.

use serde::{Deserialize, Serialize};
use std::sync::Mutex;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Reminder {
    pub id: String,
    pub title: String,
    pub body: String,
    /// Unix time in milliseconds.
    pub at: i64,
}

/// Cards waiting for the desktop popup window to pick up (it may still be loading).
#[derive(Default)]
pub struct PopupState {
    pub pending: Mutex<Vec<serde_json::Value>>,
}

#[derive(Default)]
pub struct ReminderState {
    pub items: Mutex<Vec<Reminder>>,
    pub fired: Mutex<std::collections::HashSet<String>>,
}

pub struct ShellPrefs {
    pub close_to_tray: Mutex<bool>,
}

/// Replace the list of upcoming reminders. The UI recomputes and sends the full list
/// whenever plans change, so this is idempotent.
#[tauri::command]
fn set_reminders(state: tauri::State<'_, ReminderState>, reminders: Vec<Reminder>) -> usize {
    let mut items = state.items.lock().unwrap();
    *items = reminders;
    items.len()
}

#[tauri::command]
fn set_close_to_tray(prefs: tauri::State<'_, ShellPrefs>, enabled: bool) {
    *prefs.close_to_tray.lock().unwrap() = enabled;
}

/// True when the app was started by the OS at login (autostart) rather than by the user.
#[tauri::command]
fn launched_minimized() -> bool {
    std::env::args().any(|a| a == "--minimized")
}

#[cfg(desktop)]
fn show_main(app: &tauri::AppHandle) {
    use tauri::Manager;
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}


const POPUP_W: f64 = 404.0;

/// Desktop: a small borderless, always-on-top window at the bottom-right of the screen that
/// shows reminder and alarm cards while Spindwin is minimized or in the tray.
#[cfg(desktop)]
fn popup_window(app: &tauri::AppHandle) -> Option<tauri::WebviewWindow> {
    use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};
    if let Some(w) = app.get_webview_window("popup") {
        return Some(w);
    }
    WebviewWindowBuilder::new(app, "popup", WebviewUrl::App("index.html".into()))
        .title("Spindwin")
        .inner_size(POPUP_W, 190.0)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .visible(false)
        .build()
        .ok()
}

#[cfg(desktop)]
fn place_popup(w: &tauri::WebviewWindow, height: f64) {
    let Ok(Some(m)) = w.primary_monitor() else { return };
    let scale = m.scale_factor();
    let area = m.work_area();
    let _ = w.set_size(tauri::LogicalSize::new(POPUP_W, height));
    let x = area.position.x as f64 + area.size.width as f64 - (POPUP_W + 8.0) * scale;
    let y = area.position.y as f64 + area.size.height as f64 - (height + 8.0) * scale;
    let _ = w.set_position(tauri::PhysicalPosition::new(x.round() as i32, y.round() as i32));
}

/// Queue a card for the popup window and show it without stealing focus.
/// Async on purpose: creating a webview from a sync command deadlocks WebView2 on Windows.
#[tauri::command]
async fn show_popup(app: tauri::AppHandle, state: tauri::State<'_, PopupState>, popup: serde_json::Value) -> Result<(), String> {
    state.pending.lock().unwrap().push(popup);
    #[cfg(desktop)]
    {
        use tauri::Emitter;
        if let Some(w) = popup_window(&app) {
            let _ = w.emit_to("popup", "popup-poke", ());
        }
    }
    #[cfg(not(desktop))]
    let _ = app;
    Ok(())
}

#[tauri::command]
fn take_popups(state: tauri::State<'_, PopupState>) -> Vec<serde_json::Value> {
    std::mem::take(&mut *state.pending.lock().unwrap())
}

/// The popup page measured its cards: size the window to fit, pin it bottom-right, show it.
#[tauri::command]
fn fit_popup(app: tauri::AppHandle, height: f64) {
    #[cfg(desktop)]
    {
        use tauri::Manager;
        if let Some(w) = app.get_webview_window("popup") {
            if height <= 0.0 {
                let _ = w.hide();
            } else {
                place_popup(&w, height.min(640.0));
                let _ = w.show();
            }
        }
    }
    #[cfg(not(desktop))]
    let _ = (app, height);
}

/// "Open" on a popup card: bring the main window back and go to the right page.
#[tauri::command]
fn open_main(app: tauri::AppHandle, view: Option<String>) {
    #[cfg(desktop)]
    {
        use tauri::Emitter;
        show_main(&app);
        if let Some(v) = view {
            let _ = app.emit_to("main", "navigate", v);
        }
    }
    #[cfg(not(desktop))]
    let _ = (app, view);
}

#[cfg(desktop)]
fn start_reminder_loop(app: tauri::AppHandle) {
    use tauri::{Emitter, Manager};
    use tauri_plugin_notification::NotificationExt;

    std::thread::spawn(move || loop {
        std::thread::sleep(std::time::Duration::from_secs(15));
        let now = chrono::Utc::now().timestamp_millis();
        let state = app.state::<ReminderState>();
        let due: Vec<Reminder> = {
            let items = state.items.lock().unwrap();
            let fired = state.fired.lock().unwrap();
            items
                .iter()
                // fire anything that came due in the last 10 minutes (covers sleep/wake gaps)
                .filter(|r| r.at <= now && r.at > now - 10 * 60 * 1000 && !fired.contains(&r.id))
                .cloned()
                .collect()
        };
        for r in due {
            // The UI turns this into a sound plus an in-app card or the popup window.
            // Native toast only if the main webview is gone.
            if app.get_webview_window("main").is_some() {
                let _ = app.emit_to("main", "reminder-fired", &r);
            } else {
                let _ = app.notification().builder().title(&r.title).body(&r.body).show();
            }
            state.fired.lock().unwrap().insert(r.id.clone());
        }
    });
}

#[cfg(desktop)]
fn build_tray(app: &tauri::App) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
    use tauri::Emitter;

    let open = MenuItem::with_id(app, "open", "Open Spindwin", true, None::<&str>)?;
    let today = MenuItem::with_id(app, "settle", "What do you wanna settle today?", true, None::<&str>)?;
    let focus = MenuItem::with_id(app, "focus", "Start a focus session", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &today, &focus, &sep, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Spindwin")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "settle" => {
                show_main(app);
                let _ = app.emit("tray-action", "settle");
            }
            "focus" => {
                show_main(app);
                let _ = app.emit("tray-action", "focus");
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    #[cfg(desktop)]
    {
        // Must be registered first: a second launch (e.g. from a spindwin:// link) is
        // forwarded here, and the deep-link plugin re-emits the URL to the UI.
        builder = builder
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                show_main(app);
            }))
            .plugin(tauri_plugin_autostart::init(
                tauri_plugin_autostart::MacosLauncher::LaunchAgent,
                Some(vec!["--minimized"]),
            ))
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init());
    }

    builder
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_os::init())
        .manage(ReminderState::default())
        .manage(PopupState::default())
        .manage(ShellPrefs { close_to_tray: Mutex::new(true) })
        .invoke_handler(tauri::generate_handler![set_reminders, set_close_to_tray, launched_minimized, show_popup, take_popups, fit_popup, open_main])
        .setup(|app| {
            #[cfg(desktop)]
            {
                use tauri::Manager;
                // Make sure spindwin:// opens this exe (installer registers it too; this covers dev and portable runs).
                #[cfg(any(windows, target_os = "linux"))]
                {
                    use tauri_plugin_deep_link::DeepLinkExt;
                    let _ = app.deep_link().register_all();
                }
                build_tray(app)?;
                start_reminder_loop(app.handle().clone());
                // Pre-load the hidden popup window so the first card appears instantly.
                let _ = popup_window(app.handle());
                // On small screens (e.g. 1366×768 laptops) the default size doesn't fit: maximize instead.
                if let Some(w) = app.get_webview_window("main") {
                    if let (Ok(Some(m)), Ok(size)) = (w.current_monitor(), w.outer_size()) {
                        let work = m.work_area().size;
                        if size.width > work.width || size.height + 40 > work.height {
                            let _ = w.maximize();
                        }
                    }
                }
                if std::env::args().any(|a| a == "--minimized") {
                    if let Some(w) = app.get_webview_window("main") {
                        let _ = w.hide();
                    }
                }
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            #[cfg(desktop)]
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                use tauri::Manager;
                let keep = *window.app_handle().state::<ShellPrefs>().close_to_tray.lock().unwrap();
                if keep && window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
            #[cfg(mobile)]
            let _ = (window, event);
        })
        .run(tauri::generate_context!())
        .expect("error while running Spindwin");
}
