//! The desktop app is a window around the hosted site (see tauri.conf.json, `app.windows[0].url`).
//! The website is the app: deploying it with `firebase deploy` updates every installed desktop app, no new installer needed.

pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Clearance Monitoring");
}
