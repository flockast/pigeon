import 'reflect-metadata';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import postgres from 'postgres';

const url = process.env.DATABASE_URL ?? 'postgres://pigeon:pigeon@localhost:5432/pigeon';
const migrationsDir = join(__dirname, 'migrations');

async function main(): Promise<void> {
  const sql = postgres(url, { max: 1 });
  await sql`CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
    id SERIAL PRIMARY KEY,
    hash TEXT NOT NULL,
    created_at BIGINT NOT NULL
  )`;

  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const hash = file;
    const applied = await sql`SELECT id FROM "__drizzle_migrations" WHERE hash = ${hash}`;
    if (applied.length > 0) continue;

    const statements = readFileSync(join(migrationsDir, file), 'utf8')
      .split('--> statement-breakpoint')
      .map((part) => part.trim())
      .filter(Boolean);

    for (const statement of statements) {
      await sql.unsafe(statement);
    }
    await sql`INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES (${hash}, ${Date.now()})`;
    console.log(`Применена миграция ${file}`);
  }

  await sql.end();
  console.log('Миграции завершены');
}

main().catch((error: unknown) => {
  console.error('Ошибка миграции:', error);
  process.exit(1);
});
