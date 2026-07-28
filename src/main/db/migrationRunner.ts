import type Database from 'better-sqlite3';
import { MIGRATIONS } from './migrations/index';

/** Applies pending numbered migrations, in order, each in its own transaction. Forward-only. */
export function runMigrations(db: Database.Database): void {
  const hasSchemaTable = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'")
    .get();

  const appliedVersions = new Set<number>();
  if (hasSchemaTable) {
    const rows = db.prepare('SELECT version FROM schema_migrations').all() as { version: number }[];
    for (const row of rows) appliedVersions.add(row.version);
  }

  const pending = MIGRATIONS.filter((m) => !appliedVersions.has(m.version)).sort((a, b) => a.version - b.version);

  for (const migration of pending) {
    const applyMigration = db.transaction(() => {
      db.exec(migration.sql);
      db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(migration.version);
    });
    applyMigration();
  }
}
