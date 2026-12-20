use rusqlite::{Connection, Result, params};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct Database {
    pub conn: Mutex<Connection>,
    pub db_path: PathBuf,
    pub backup_dir: PathBuf,
}

impl Database {
    pub fn new(db_path: PathBuf, backup_dir: PathBuf) -> Result<Self> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent).ok();
        }
        std::fs::create_dir_all(&backup_dir).ok();
        let conn = Connection::open(&db_path)?;
        conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;")?;
        let db = Self { conn: Mutex::new(conn), db_path, backup_dir };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                cover_color TEXT NOT NULL DEFAULT '#1e1e28',
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS chapters (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                subtitle TEXT NOT NULL DEFAULT '',
                content TEXT NOT NULL DEFAULT '',
                sort_order INTEGER NOT NULL DEFAULT 0,
                word_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS characters (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                last_used_at TEXT NOT NULL DEFAULT (datetime('now')),
                use_count INTEGER NOT NULL DEFAULT 1,
                UNIQUE(project_id, name)
            );

            CREATE TABLE IF NOT EXISTS writing_sessions (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                chapter_id TEXT REFERENCES chapters(id) ON DELETE SET NULL,
                started_at TEXT NOT NULL,
                ended_at TEXT,
                words_written INTEGER NOT NULL DEFAULT 0,
                duration_seconds INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );"
        )?;

        // Migration: add last_chapter_id and last_page to projects
        let has_col: bool = conn
            .prepare("SELECT last_chapter_id FROM projects LIMIT 0")
            .is_ok();
        if !has_col {
            conn.execute_batch(
                "ALTER TABLE projects ADD COLUMN last_chapter_id TEXT DEFAULT NULL;
                 ALTER TABLE projects ADD COLUMN last_page INTEGER NOT NULL DEFAULT 0;"
            )?;
        }

        Ok(())
    }
}

pub fn ensure_default_project(db: &Database) -> Result<String> {
    let conn = db.conn.lock().unwrap();
    let existing: Option<String> = conn
        .query_row("SELECT id FROM projects LIMIT 1", [], |row| row.get(0))
        .ok();

    if let Some(id) = existing {
        return Ok(id);
    }

    let id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO projects (id, title) VALUES (?1, ?2)",
        params![id, "My First Book"],
    )?;

    let ch_id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO chapters (id, project_id, title, sort_order) VALUES (?1, ?2, ?3, 0)",
        params![ch_id, id, "Chapter 1"],
    )?;

    Ok(id)
}
