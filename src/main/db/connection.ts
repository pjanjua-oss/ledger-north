import Database from 'better-sqlite3';
import { runMigrations } from './migrationRunner';
import { createKysely, type AppDb } from './schema';

export interface CompanyConnection {
  sqlite: Database.Database;
  db: AppDb;
  filePath: string;
}

/** Opens (creating if needed) a company file at `filePath`, applying any pending migrations. */
export function openCompanyDatabase(filePath: string): CompanyConnection {
  const sqlite = new Database(filePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  runMigrations(sqlite);
  return { sqlite, db: createKysely(sqlite), filePath };
}

export function closeCompanyDatabase(connection: CompanyConnection): void {
  connection.sqlite.close();
}
