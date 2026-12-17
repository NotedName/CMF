//! The desktop app is a window around the hosted site (see tauri.conf.json, `app.windows[0].url`).
//! The website is the app: deploying it with `firebase deploy` updates every installed desktop app, no new installer needed.
//! This file only adds what a website cannot do: remember the window, run a single copy, live in the system tray,
//! start with Windows and open links in the browser. The site asks for these through the capability in capabilities/main.json.

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, State, WindowEvent,
};
use tauri_plugin_autostart::MacosLauncher;

const TRAY_ID: &str = "main";

/// true while Settings > "Keep running in the tray when closed" is on. The site sends it on every launch.
struct CloseToTray(AtomicBool);

fn show_main_window(app: &AppHandle) {
    let window = app.get_webview_window("main").expect("main window is missing");
    window.show().expect("could not show the window");
    window.unminimize().expect("could not restore the window");
    window.set_focus().expect("could not focus the window");
}

#[tauri::command]
fn set_close_to_tray(app: AppHandle, state: State<CloseToTray>, enabled: bool) -> Result<(), String> {
    state.0.store(enabled, Ordering::Relaxed);
    app.tray_by_id(TRAY_ID)
        .ok_or("The tray icon is missing")?
        .set_visible(enabled)
        .map_err(|e| e.to_string())
}

pub fn run() {
    tauri::Builder::default()
        // Opening the app again brings the running copy to the front (it may be hidden in the tray). Must be the first plugin.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main_window(app)))
        // Remembers the window's size, position, maximized state and title bar between launches.
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_opener::init())
        .manage(CloseToTray(AtomicBool::new(false)))
        .invoke_handler(tauri::generate_handler![set_close_to_tray])
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Open Clearance Monitoring", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            let tray = TrayIconBuilder::with_id(TRAY_ID)
                .icon(app.default_window_icon().ok_or("The app icon is missing")?.clone())
                .tooltip("Clearance Monitoring")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => show_main_window(app),
                    "quit" => app.exit(0),
                    id => panic!("unknown tray menu item: {id}"),
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show_main_window(tray.app_handle());
                    }
                })
                .build(app)?;
            tray.set_visible(false)?;   // hidden until the person turns the setting on
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.state::<CloseToTray>().0.load(Ordering::Relaxed) {
                    api.prevent_close();
                    window.hide().expect("could not hide the window");
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Clearance Monitoring");
}
