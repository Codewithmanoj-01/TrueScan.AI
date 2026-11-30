import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '..', 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'truescan.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'admin')) DEFAULT 'user',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_code TEXT NOT NULL UNIQUE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    submitted_by_name TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    source TEXT DEFAULT '',
    category TEXT NOT NULL DEFAULT 'General',
    classification TEXT NOT NULL CHECK(classification IN ('Likely Real', 'Likely Fake', 'Suspicious')),
    confidence_score REAL NOT NULL,
    real_pct REAL NOT NULL,
    fake_pct REAL NOT NULL,
    suspicious_pct REAL NOT NULL,
    indicators_json TEXT NOT NULL,
    preprocessing_json TEXT NOT NULL,
    citations_json TEXT NOT NULL DEFAULT '[]',
    search_queries_json TEXT NOT NULL DEFAULT '[]',
    summary_verdict TEXT NOT NULL,
    model_used TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Safe migration for existing local SQLite databases
const articleColumns = db.prepare('PRAGMA table_info(articles)').all().map((c) => c.name);
if (!articleColumns.includes('citations_json')) {
  db.exec("ALTER TABLE articles ADD COLUMN citations_json TEXT NOT NULL DEFAULT '[]'");
}
if (!articleColumns.includes('search_queries_json')) {
  db.exec("ALTER TABLE articles ADD COLUMN search_queries_json TEXT NOT NULL DEFAULT '[]'");
}

export function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

export function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

export function nextRecordCode() {
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM articles').get();
  const num = String(row.next_id).padStart(4, '0');
  const year = new Date().getFullYear();
  return `TS-${year}-${num}`;
}
