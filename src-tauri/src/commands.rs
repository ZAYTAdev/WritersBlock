use crate::db::Database;
use crate::DataDirState;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::State;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Project {
    pub id: String,
    pub title: String,
    pub description: String,
    pub cover_color: String,
    pub sort_order: i32,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Chapter {
    pub id: String,
    pub project_id: String,
    pub title: String,
    pub subtitle: String,
    pub content: String,
    pub sort_order: i32,
    pub word_count: i32,
    pub created_at: String,
    pub updated_at: String,
}

// ── Projects ──

#[tauri::command]
pub fn list_projects(db: State<Database>) -> Result<Vec<Project>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, title, description, cover_color, sort_order, created_at, updated_at FROM projects ORDER BY sort_order")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Project {
                id: row.get(0)?,
                title: row.get(1)?,
                description: row.get(2)?,
                cover_color: row.get(3)?,
                sort_order: row.get(4)?,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

const COVER_COLORS: &[&str] = &[
    "#2d1b4e", "#1b3a4e", "#4e1b1b", "#1b4e2d", "#4e3b1b",
    "#1b2d4e", "#3a1b4e", "#4e1b3a", "#1b4e4e", "#4e4e1b",
];

#[tauri::command]
pub fn create_project(db: State<Database>, title: String) -> Result<Project, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let id = uuid::Uuid::new_v4().to_string();
    let max_order: i32 = conn
        .query_row("SELECT COALESCE(MAX(sort_order), -1) FROM projects", [], |r| r.get(0))
        .unwrap_or(-1);
    let color_idx = (max_order + 1) as usize % COVER_COLORS.len();
    conn.execute(
        "INSERT INTO projects (id, title, cover_color, sort_order) VALUES (?1, ?2, ?3, ?4)",
        params![id, title, COVER_COLORS[color_idx], max_order + 1],
    )
    .map_err(|e| e.to_string())?;

    let ch_id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO chapters (id, project_id, title, sort_order) VALUES (?1, ?2, ?3, 0)",
        params![ch_id, id, "Chapter 1"],
    )
    .map_err(|e| e.to_string())?;

    conn.query_row(
        "SELECT id, title, description, cover_color, sort_order, created_at, updated_at FROM projects WHERE id = ?1",
        params![id],
        |row| {
            Ok(Project {
                id: row.get(0)?,
                title: row.get(1)?,
                description: row.get(2)?,
                cover_color: row.get(3)?,
                sort_order: row.get(4)?,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

// ── Writing Sessions ──

#[derive(Serialize)]
pub struct WritingSession {
    pub id: String,
    pub project_id: String,
    pub chapter_id: Option<String>,
    pub started_at: String,
    pub ended_at: Option<String>,
    pub words_written: i32,
    pub duration_seconds: i32,
}

#[tauri::command]
pub fn start_writing_session(
    db: State<Database>,
    project_id: String,
    chapter_id: Option<String>,
) -> Result<String, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO writing_sessions (id, project_id, chapter_id, started_at) VALUES (?1, ?2, ?3, datetime('now'))",
        params![id, project_id, chapter_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(id)
}

#[tauri::command]
pub fn end_writing_session(
    db: State<Database>,
    session_id: String,
    words_written: i32,
    duration_seconds: i32,
) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE writing_sessions SET ended_at = datetime('now'), words_written = ?1, duration_seconds = ?2 WHERE id = ?3",
        params![words_written, duration_seconds, session_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[derive(Serialize)]
pub struct WritingStats {
    pub total_words: i32,
    pub total_sessions: i32,
    pub total_seconds: i32,
    pub today_words: i32,
    pub today_seconds: i32,
    pub streak_days: i32,
    pub avg_words_per_session: i32,
    pub projects: Vec<ProjectWritingStats>,
}

#[derive(Serialize)]
pub struct ProjectWritingStats {
    pub project_id: String,
    pub project_title: String,
    pub total_words: i32,
    pub total_seconds: i32,
    pub session_count: i32,
}

#[tauri::command]
pub fn get_writing_stats(db: State<Database>) -> Result<WritingStats, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;

    // Totals
    let (total_words, total_sessions, total_seconds): (i32, i32, i32) = conn
        .query_row(
            "SELECT COALESCE(SUM(words_written), 0), COUNT(*), COALESCE(SUM(duration_seconds), 0) FROM writing_sessions WHERE ended_at IS NOT NULL",
            [],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )
        .map_err(|e| e.to_string())?;

    // Today
    let (today_words, today_seconds): (i32, i32) = conn
        .query_row(
            "SELECT COALESCE(SUM(words_written), 0), COALESCE(SUM(duration_seconds), 0) FROM writing_sessions WHERE date(started_at) = date('now') AND ended_at IS NOT NULL",
            [],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|e| e.to_string())?;

    // Streak: count consecutive days ending with today (or yesterday)
    let mut stmt = conn
        .prepare("SELECT DISTINCT date(started_at) as d FROM writing_sessions WHERE ended_at IS NOT NULL ORDER BY d DESC")
        .map_err(|e| e.to_string())?;
    let dates: Vec<String> = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let today = conn
        .query_row("SELECT date('now')", [], |row| row.get::<_, String>(0))
        .map_err(|e| e.to_string())?;

    let mut streak_days = 0i32;
    if !dates.is_empty() {
        let first = &dates[0];
        if *first == today || is_yesterday(&today, first) {
            streak_days = 1;
            for i in 1..dates.len() {
                if is_consecutive(&dates[i], &dates[i - 1]) {
                    streak_days += 1;
                } else {
                    break;
                }
            }
        }
    }

    let avg_words_per_session = if total_sessions > 0 {
        total_words / total_sessions
    } else {
        0
    };

    // Per-project stats
    let mut pstmt = conn
        .prepare(
            "SELECT ws.project_id, p.title, COALESCE(SUM(ws.words_written), 0), COALESCE(SUM(ws.duration_seconds), 0), COUNT(*)
             FROM writing_sessions ws
             JOIN projects p ON p.id = ws.project_id
             WHERE ws.ended_at IS NOT NULL
             GROUP BY ws.project_id"
        )
        .map_err(|e| e.to_string())?;
    let projects: Vec<ProjectWritingStats> = pstmt
        .query_map([], |row| {
            Ok(ProjectWritingStats {
                project_id: row.get(0)?,
                project_title: row.get(1)?,
                total_words: row.get(2)?,
                total_seconds: row.get(3)?,
                session_count: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(WritingStats {
        total_words,
        total_sessions,
        total_seconds,
        today_words,
        today_seconds,
        streak_days,
        avg_words_per_session,
        projects,
    })
}

fn is_yesterday(today: &str, candidate: &str) -> bool {
    if let (Some(t), Some(c)) = (parse_date(today), parse_date(candidate)) {
        t.saturating_sub(c) == 1
    } else {
        false
    }
}

fn is_consecutive(earlier: &str, later: &str) -> bool {
    if let (Some(e), Some(l)) = (parse_date(earlier), parse_date(later)) {
        l.saturating_sub(e) == 1
    } else {
        false
    }
}

fn parse_date(s: &str) -> Option<u32> {
    let parts: Vec<&str> = s.split('-').collect();
    if parts.len() != 3 { return None; }
    let y: u32 = parts[0].parse().ok()?;
    let m: u32 = parts[1].parse().ok()?;
    let d: u32 = parts[2].parse().ok()?;
    Some(y * 10000 + m * 100 + d)
}

// ── Settings ──

#[tauri::command]
pub fn get_all_settings(db: State<Database>) -> Result<HashMap<String, String>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT key, value FROM settings")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|e| e.to_string())?;
    let mut map = HashMap::new();
    for row in rows {
        let (k, v) = row.map_err(|e| e.to_string())?;
        map.insert(k, v);
    }
    Ok(map)
}

#[tauri::command]
pub fn set_setting(db: State<Database>, key: String, value: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

// ── Chapters ──

#[tauri::command]
pub fn list_chapters(db: State<Database>, project_id: String) -> Result<Vec<Chapter>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, project_id, title, subtitle, content, sort_order, word_count, created_at, updated_at FROM chapters WHERE project_id = ?1 ORDER BY sort_order")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![project_id], |row| {
            Ok(Chapter {
                id: row.get(0)?,
                project_id: row.get(1)?,
                title: row.get(2)?,
                subtitle: row.get(3)?,
                content: row.get(4)?,
                sort_order: row.get(5)?,
                word_count: row.get(6)?,
                created_at: row.get(7)?,
                updated_at: row.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_chapter(
    db: State<Database>,
    project_id: String,
    title: String,
) -> Result<Chapter, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let id = uuid::Uuid::new_v4().to_string();
    let max_order: i32 = conn
        .query_row(
            "SELECT COALESCE(MAX(sort_order), -1) FROM chapters WHERE project_id = ?1",
            params![project_id],
            |r| r.get(0),
        )
        .unwrap_or(-1);
    conn.execute(
        "INSERT INTO chapters (id, project_id, title, sort_order) VALUES (?1, ?2, ?3, ?4)",
        params![id, project_id, title, max_order + 1],
    )
    .map_err(|e| e.to_string())?;

    conn.query_row(
        "SELECT id, project_id, title, subtitle, content, sort_order, word_count, created_at, updated_at FROM chapters WHERE id = ?1",
        params![id],
        |row| {
            Ok(Chapter {
                id: row.get(0)?,
                project_id: row.get(1)?,
                title: row.get(2)?,
                subtitle: row.get(3)?,
                content: row.get(4)?,
                sort_order: row.get(5)?,
                word_count: row.get(6)?,
                created_at: row.get(7)?,
                updated_at: row.get(8)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn save_chapter_content(
    db: State<Database>,
    chapter_id: String,
    content: String,
    word_count: i32,
) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE chapters SET content = ?1, word_count = ?2, updated_at = datetime('now') WHERE id = ?3",
        params![content, word_count, chapter_id],
    )
    .map_err(|e| e.to_string())?;

    // Write human-readable backup (best-effort — never block the save)
    if let Ok(row) = conn.query_row(
        "SELECT p.title, c.title, c.sort_order FROM chapters c JOIN projects p ON p.id = c.project_id WHERE c.id = ?1",
        params![chapter_id],
        |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?, row.get::<_, i32>(2)?)),
    ) {
        let (project_title, chapter_title, sort_order) = row;
        if let Err(e) = crate::backup::write_chapter_backup(
            &db.backup_dir,
            &project_title,
            &chapter_title,
            sort_order,
            &content,
        ) {
            eprintln!("Backup write failed (non-fatal): {}", e);
        }
    }

    Ok(())
}

#[tauri::command]
pub fn rename_chapter(
    db: State<Database>,
    chapter_id: String,
    subtitle: String,
) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE chapters SET subtitle = ?1, updated_at = datetime('now') WHERE id = ?2",
        params![subtitle, chapter_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_chapter(db: State<Database>, chapter_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM chapters WHERE id = ?1", params![chapter_id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn get_default_project_id(db: State<Database>) -> Result<String, String> {
    crate::db::ensure_default_project(&db).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn rename_project(
    db: State<Database>,
    project_id: String,
    title: String,
) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE projects SET title = ?1, updated_at = datetime('now') WHERE id = ?2",
        params![title, project_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_project(db: State<Database>, project_id: String) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM projects WHERE id = ?1", params![project_id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[derive(Serialize, Deserialize)]
pub struct ProjectPosition {
    pub last_chapter_id: Option<String>,
    pub last_page: i32,
}

#[tauri::command]
pub fn save_project_position(
    db: State<Database>,
    project_id: String,
    chapter_id: String,
    page: i32,
) -> Result<(), String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE projects SET last_chapter_id = ?1, last_page = ?2, updated_at = datetime('now') WHERE id = ?3",
        params![chapter_id, page, project_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn get_project_position(
    db: State<Database>,
    project_id: String,
) -> Result<ProjectPosition, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    conn.query_row(
        "SELECT last_chapter_id, last_page FROM projects WHERE id = ?1",
        params![project_id],
        |row| {
            Ok(ProjectPosition {
                last_chapter_id: row.get(0)?,
                last_page: row.get(1)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

// ── Data Directory ──

#[derive(Serialize)]
pub struct DataDirInfo {
    pub current_dir: String,
    pub db_path: String,
    pub backup_dir: String,
}

#[tauri::command]
pub fn get_data_dir(db: State<Database>, dirs: State<DataDirState>) -> Result<DataDirInfo, String> {
    Ok(DataDirInfo {
        current_dir: dirs.saves_dir.to_string_lossy().to_string(),
        db_path: db.db_path.to_string_lossy().to_string(),
        backup_dir: db.backup_dir.to_string_lossy().to_string(),
    })
}

#[tauri::command]
pub fn change_data_dir(
    db: State<Database>,
    dirs: State<DataDirState>,
    new_dir: String,
) -> Result<String, String> {
    let new_path = std::path::PathBuf::from(&new_dir);

    let new_main = new_path.join("main");
    std::fs::create_dir_all(&new_main).map_err(|e| format!("Failed to create directory: {}", e))?;

    let new_db = new_main.join("writersblock.db");
    if !new_db.exists() {
        std::fs::copy(&db.db_path, &new_db).map_err(|e| format!("Failed to copy database: {}", e))?;
    }

    let new_backup = new_path.join("backups");
    std::fs::create_dir_all(&new_backup).ok();

    if db.backup_dir.exists() {
        copy_dir_recursive(&db.backup_dir, &new_backup).ok();
    }

    let config_file = dirs.saves_dir.join("config.json");
    std::fs::create_dir_all(&dirs.saves_dir).ok();
    let config = serde_json::json!({ "data_dir": new_dir });
    std::fs::write(&config_file, serde_json::to_string_pretty(&config).unwrap())
        .map_err(|e| format!("Failed to save config: {}", e))?;

    Ok("Data directory changed. Restart WritersBlock for changes to take effect.".to_string())
}

fn copy_dir_recursive(src: &std::path::Path, dst: &std::path::Path) -> std::io::Result<()> {
    if !dst.exists() {
        std::fs::create_dir_all(dst)?;
    }
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let dest_path = dst.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_dir_recursive(&entry.path(), &dest_path)?;
        } else {
            std::fs::copy(entry.path(), dest_path)?;
        }
    }
    Ok(())
}

// ── Project Stats ──

#[derive(Serialize)]
pub struct ProjectStats {
    pub project_id: String,
    pub chapter_count: i32,
    pub total_word_count: i32,
}

#[tauri::command]
pub fn get_all_project_stats(db: State<Database>) -> Result<Vec<ProjectStats>, String> {
    let conn = db.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT p.id, COUNT(c.id), COALESCE(SUM(c.word_count), 0)
             FROM projects p LEFT JOIN chapters c ON c.project_id = p.id
             GROUP BY p.id"
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(ProjectStats {
                project_id: row.get(0)?,
                chapter_count: row.get(1)?,
                total_word_count: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}
