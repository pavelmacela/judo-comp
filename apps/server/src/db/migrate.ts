import { migrate } from 'drizzle-orm/libsql/migrator';
import { db } from './client.js';

export async function runMigrations() {
  await migrate(db, { migrationsFolder: './src/db/migrations' });
  console.log('[DB] Migrations applied successfully');
}
