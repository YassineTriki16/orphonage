const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../data.db'));

// Initialize database schema
function initDatabase() {
    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'FAMILY')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS family_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      primary_applicant_name TEXT NOT NULL,
      phone TEXT,
      region TEXT,
      household_size INTEGER,
      motivation TEXT,
      preferred_age_min INTEGER,
      preferred_age_max INTEGER,
      special_needs_ok INTEGER DEFAULT 0,
      special_needs_details TEXT,
      verification_status TEXT DEFAULT 'DRAFT' CHECK(verification_status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
      verification_notes TEXT,
      submitted_at DATETIME,
      verified_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS child_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      display_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      region TEXT,
      needs_tags TEXT,
      preferences TEXT,
      urgency TEXT DEFAULT 'MEDIUM' CHECK(urgency IN ('LOW', 'MEDIUM', 'HIGH')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_user_id INTEGER NOT NULL,
      child_id INTEGER NOT NULL,
      status TEXT DEFAULT 'RECEIVED' CHECK(status IN ('RECEIVED', 'REVIEWING', 'APPROVED', 'DECLINED')),
      admin_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_user_id) REFERENCES users(id),
      FOREIGN KEY (child_id) REFERENCES child_profiles(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER,
      action_type TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (actor_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS blocked_identities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT,
      phone TEXT,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

initDatabase();

module.exports = db;
