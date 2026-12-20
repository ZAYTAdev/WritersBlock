mod backup;
mod commands;
mod db;

use db::Database;
use std::path::PathBuf;
use tauri::{Manager, RunEvent, WindowEvent};

fn get_portable_saves_dir() -> PathBuf {
    // Portable app: Saves folder next to the executable
    if let Ok(exe) = std::env::current_exe() {
        if let Some(exe_dir) = exe.parent() {
            return exe_dir.join("Saves");
        }
    }
    // Fallback: current working directory
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("Saves")
}

fn read_config_data_dir(saves_dir: &PathBuf) -> Option<PathBuf> {
    let config_file = saves_dir.join("config.json");
    if config_file.exists() {
        if let Ok(contents) = std::fs::read_to_string(&config_file) {
            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&contents) {
                if let Some(dir) = json.get("data_dir").and_then(|v| v.as_str()) {
                    let p = PathBuf::from(dir);
                    if p.exists() || std::fs::create_dir_all(&p).is_ok() {
                        return Some(p);
                    }
                }
            }
        }
    }
    None
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let saves_dir = get_portable_saves_dir();
            std::fs::create_dir_all(&saves_dir).ok();

            let data_dir = read_config_data_dir(&saves_dir).unwrap_or_else(|| saves_dir.clone());

            let db_path = data_dir.join("main").join("writersblock.db");
            let backup_dir = data_dir.join("backups");

            let database = Database::new(db_path, backup_dir).expect("failed to initialize database");
            app.manage(database);
            app.manage(DataDirState {
                saves_dir,
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_projects,
            commands::create_project,
            commands::list_chapters,
            commands::create_chapter,
            commands::save_chapter_content,
            commands::rename_chapter,
            commands::delete_chapter,
            commands::get_default_project_id,
            commands::rename_project,
            commands::delete_project,
            commands::get_all_project_stats,
            commands::save_project_position,
            commands::get_project_position,
            commands::start_writing_session,
            commands::end_writing_session,
            commands::get_writing_stats,
            commands::get_all_settings,
            commands::set_setting,
            commands::get_data_dir,
            commands::change_data_dir,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|_app, event| {
        if let RunEvent::WindowEvent { event: WindowEvent::Destroyed, .. } = &event {
            std::process::exit(0);
        }
    });
}

pub struct DataDirState {
    pub saves_dir: PathBuf,
}
