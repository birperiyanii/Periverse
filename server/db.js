'use strict';
// Periverse — veritabanı katmanı (Node yerleşik node:sqlite, ek paket gerektirmez)
// Node >= 22.13 gerekir.

// node:sqlite deneysel uyarısını gizle, diğer uyarıları göster
process.removeAllListeners('warning');
process.on('warning', (w) => {
  if (w && w.name === 'ExperimentalWarning' && /SQLite/i.test(w.message)) return;
  console.warn(w && w.stack ? w.stack : String(w));
});

// Birincil sürücü: better-sqlite3 (spesifikasyon). Kurulu değilse Node'un yerleşik node:sqlite modülüne düşer.
let BetterSqlite = null;
if (process.env.PERIVERSE_SQLITE !== 'node') { try { BetterSqlite = require('better-sqlite3'); } catch { BetterSqlite = null; } }
let DatabaseSync = null;
if (!BetterSqlite) {
  try { ({ DatabaseSync } = require('node:sqlite')); }
  catch (e) { console.error('HATA: better-sqlite3 kurulu değil ve node:sqlite bulunamadı. "npm install" çalıştırın veya Node 22.13+ kullanın. Şu an: ' + process.version); process.exit(1); }
}
const DRIVER = BetterSqlite ? 'better-sqlite3' : 'node:sqlite';
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const DATA_DIR = process.env.PERIVERSE_DATA_DIR || __dirname;
const DB_PATH = path.join(DATA_DIR, 'data.db');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

const FLAG_DEFAULTS = {
  module_vertical_video: 'public',
  module_text_stream: 'owner_only',
  module_horizontal_video: 'owner_only',
  module_messages: 'owner_only',
  feature_badges: 'owner_only',
  feature_verification: 'owner_only',
  feature_premium: 'owner_only',
  feature_username_change: 'owner_only',
};
const FLAG_VALUES = ['owner_only', 'public', 'off'];

const PARAM_DEFS = {
  undo_window_sec: { def: 8, min: 5, max: 10, label: 'Geri alma süresi (sn)' },
  text_public_threshold: { def: 15, min: 15, max: 20, label: 'Metin akışı public eşiği (gönderi)' },
  video_public_threshold: { def: 8, min: 8, max: 12, label: 'Video modülü public eşiği (gönderi)' },
};

const BADGES = {
  identity: { label: 'Kimlik', color: '#55B9FF', desc: 'Kimliği doğrulanmış hesap.' },
  notable: { label: 'Tanınmış Kişi', color: '#FF9200', desc: 'Kamuoyunca tanınan kişi veya marka.' },
  ai_creator: { label: 'AI Creator', color: '#B879FF', desc: 'Yapay zekâ ile içerik üreten doğrulanmış üretici.' },
  official: { label: 'Resmî Ekip', color: '#45D483', desc: 'Periverse resmî ekip hesabı.' },
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  avatar TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  theme TEXT NOT NULL DEFAULT 'auto',
  is_test INTEGER NOT NULL DEFAULT 0,
  premium_until INTEGER,
  username_changed_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS badges (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  granted_by INTEGER,
  granted_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, badge_type)
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  orientation TEXT,
  title TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  text_body TEXT NOT NULL DEFAULT '',
  media TEXT,
  thumb TEXT,
  width INTEGER,
  height INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER,
  deleted_at INTEGER,
  undo_until INTEGER
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS likes (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at);
CREATE TABLE IF NOT EXISTS follows (
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  bg TEXT,
  media TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_msg_pair ON messages(sender_id, recipient_id, created_at);
CREATE TABLE IF NOT EXISTS notes (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS verification_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  full_name TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  decided_by INTEGER
);
CREATE TABLE IF NOT EXISTS saves (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE TABLE IF NOT EXISTS reposts (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_reposts_post ON reposts(post_id);
CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  meta TEXT,
  created_at INTEGER NOT NULL
);
`;

function openDb() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = BetterSqlite ? new BetterSqlite(DB_PATH) : new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  // Basit sütun göçleri (mevcut veritabanlarını bozmadan)
  const addCol = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name);
    if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  addCol('posts', 'view_count', 'INTEGER NOT NULL DEFAULT 0');
  addCol('users', 'pronouns', "TEXT NOT NULL DEFAULT ''");
  addCol('users', 'website', "TEXT NOT NULL DEFAULT ''");
  const getCfg = db.prepare('SELECT value FROM config WHERE key = ?');
  const setCfg = db.prepare('INSERT INTO config(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const [k, v] of Object.entries(FLAG_DEFAULTS)) if (!getCfg.get(k)) setCfg.run(k, v);
  for (const [k, d] of Object.entries(PARAM_DEFS)) if (!getCfg.get(k)) setCfg.run(k, String(d.def));
  if (!getCfg.get('jwt_secret')) setCfg.run('jwt_secret', crypto.randomBytes(48).toString('hex'));
  return db;
}

function audit(db, actorId, action, targetType, targetId, meta) {
  db.prepare('INSERT INTO audit_log(actor_id, action, target_type, target_id, meta, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId ?? null, action, targetType ?? null, targetId == null ? null : String(targetId), meta ? JSON.stringify(meta) : null, Date.now());
}

module.exports = { DRIVER, openDb, audit, DB_PATH, UPLOAD_DIR, FLAG_DEFAULTS, FLAG_VALUES, PARAM_DEFS, BADGES };
