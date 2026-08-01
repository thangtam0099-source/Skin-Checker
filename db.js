// db.js — Ket noi SQLite va khoi tao schema cho SkinCheck
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

// Cho phep override duong dan database qua bien moi truong DB_PATH.
// Khi deploy tren Render voi persistent disk, dat DB_PATH = <mount-path>/skincheck.sqlite
// de du lieu khong bi mat moi khi service redeploy/restart.
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "skincheck.sqlite");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inci TEXT UNIQUE NOT NULL,
      common_name TEXT,
      category TEXT,
      functions TEXT NOT NULL DEFAULT '[]',      -- JSON array
      skin_types TEXT NOT NULL DEFAULT '[]',      -- JSON array
      comedogenic INTEGER DEFAULT 0,
      irritation INTEGER DEFAULT 0,
      pregnancy TEXT DEFAULT 'Chua du du lieu',
      safety TEXT DEFAULT 'Medium',
      evidence TEXT DEFAULT 'Limited',
      description TEXT,
      "references" TEXT NOT NULL DEFAULT '[]',    -- JSON array
      aliases TEXT NOT NULL DEFAULT '[]',          -- JSON array
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS scoring_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ingredient TEXT UNIQUE NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      reason TEXT,
      category TEXT,
      level TEXT DEFAULT 'Trung binh',
      "references" TEXT NOT NULL DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS interaction_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ingredients TEXT NOT NULL DEFAULT '[]',   -- JSON array of 2+ INCI names
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      ingredients_text TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

init();

module.exports = db;
