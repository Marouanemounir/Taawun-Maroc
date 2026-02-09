import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'taawun.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS needs (
    id TEXT PRIMARY KEY,
    original_text TEXT NOT NULL,
    translated_text TEXT,
    type TEXT,
    location_name TEXT,
    latitude REAL,
    longitude REAL,
    urgency INTEGER DEFAULT 5,
    quantity TEXT,
    image_url TEXT,
    status TEXT DEFAULT 'pending',
    priority_score REAL DEFAULT 0,
    priority_reasoning TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    processed_at TEXT,
    dedupe_group TEXT
  );

  CREATE TABLE IF NOT EXISTS volunteers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    skills TEXT,
    latitude REAL,
    longitude REAL,
    location_name TEXT,
    availability TEXT DEFAULT 'available',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    need_id TEXT,
    volunteer_id TEXT,
    score REAL,
    reasoning TEXT,
    status TEXT DEFAULT 'suggested',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (need_id) REFERENCES needs(id),
    FOREIGN KEY (volunteer_id) REFERENCES volunteers(id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    title TEXT,
    summary_fr TEXT,
    summary_ar TEXT,
    stats TEXT,
    heatmap_data TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS agent_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_name TEXT,
    action TEXT,
    input_summary TEXT,
    output_summary TEXT,
    gemini_prompt TEXT,
    gemini_response TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
