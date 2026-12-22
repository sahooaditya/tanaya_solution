import "../load-env.cjs";
import pg from "pg";
import { readdir, readFile } from "node:fs/promises";
import { migrationChecksum, matchesMigrationChecksum } from "./migration-checksum.mjs";

const directory = new URL("./migrations/", import.meta.url);

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL before running migrations.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(78124001)");
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      checksum text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
  for (const filename of files) {
    const sql = await readFile(new URL(filename, directory), "utf8");
    const checksum = migrationChecksum(sql);
    const existing = await client.query("SELECT checksum FROM schema_migrations WHERE filename = $1", [filename]);
    if (existing.rowCount) {
      if (!matchesMigrationChecksum(sql, existing.rows[0].checksum)) {
        throw new Error(`Applied migration changed: ${filename}`);
      }
      continue;
    }
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)", [filename, checksum]);
    console.log(`Applied ${filename}`);
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}

