import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import { mkdirSync } from 'fs';
import path from 'path';

declare global {
  var __db: ReturnType<typeof drizzle<typeof schema>> | undefined;
}

export function getDb() {
  if (!globalThis.__db) {
    const dbPath = process.env.DATABASE_PATH ?? 'workbook.db';
    // Ensure parent directory exists
    const dir = path.dirname(path.resolve(dbPath));
    mkdirSync(dir, { recursive: true });
    const sqlite = new Database(dbPath);
    // Enable WAL mode for better concurrent read performance
    sqlite.pragma('journal_mode = WAL');
    globalThis.__db = drizzle(sqlite, { schema });
  }
  return globalThis.__db;
}
