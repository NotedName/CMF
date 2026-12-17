fn main() {
    // App commands are blocked for the hosted site unless a capability allows them (capabilities/main.json).
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["set_close_to_tray"])),
    )
    .expect("failed to run tauri-build");
}
