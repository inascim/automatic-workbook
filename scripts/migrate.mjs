import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync, readdirSync, readFileSync } from 'fs';
import { dirname, resolve, join } from 'path';
import { createHash } from 'crypto';

const dbPath = process.env.DATABASE_PATH ?? 'workbook.db';
mkdirSync(dirname(resolve(dbPath)), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');

// Ensure the migrations tracking table exists before we touch it
sqlite.exec(`CREATE TABLE IF NOT EXISTS __drizzle_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hash TEXT NOT NULL,
  created_at NUMERIC
)`);

const migrationsFolder = './drizzle/migrations';

// Get hashes already tracked
const tracked = new Set(
  sqlite.prepare('SELECT hash FROM __drizzle_migrations').all().map(r => r.hash)
);

// For each migration file, if its hash isn't tracked but the SQL would fail with
// "duplicate column", mark it as applied so Drizzle doesn't choke on it.
const files = readdirSync(migrationsFolder)
  .filter(f => f.endsWith('.sql'))
  .sort();

for (const file of files) {
  const sql = readFileSync(join(migrationsFolder, file), 'utf8');
  const hash = createHash('sha256').update(sql).digest('hex');

  if (tracked.has(hash)) continue;

  // Try each statement; if it fails with duplicate column, treat as already applied
  const statements = sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean);
  let alreadyApplied = false;

  for (const stmt of statements) {
    try {
      sqlite.exec(stmt);
    } catch (err) {
      if (err.message.includes('duplicate column name')) {
        alreadyApplied = true;
      } else {
        throw err;
      }
    }
  }

  if (alreadyApplied) {
    sqlite.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)').run(hash, Date.now());
    console.log(`Marked as applied (columns already existed): ${file}`);
  } else {
    // Statements ran fine — record them
    sqlite.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)').run(hash, Date.now());
    console.log(`Applied: ${file}`);
  }

  tracked.add(hash);
}

// Now let Drizzle do its normal run — everything should be tracked and it's a no-op
const db = drizzle(sqlite);
migrate(db, { migrationsFolder });
console.log('Migrations complete.');
sqlite.close();
