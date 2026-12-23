import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../../src/app";
import type { Database } from "../../src/repositories/postgres-repository";

// The browser suite uses an in-memory database and never connects to Neon.
const pg = new PGlite();
for (const filename of ["001_initial.sql", "002_api_resource_records.sql", "003_organizations_api.sql",
  "004_domain_api_tables.sql", "005_invitation_email.sql", "006_background_jobs.sql"]) {
  await pg.exec(await readFile(new URL(`../../database/migrations/${filename}`, import.meta.url), "utf8"));
}
const db: Database = {
  async query(sql, values) {
    const result = await pg.query<{ id: string; payload: object }>(sql, values);
    return { rows: result.rows, rowCount: result.affectedRows ?? result.rows.length };
  },
  async end() { await pg.close(); },
};
const app = createApp(db);
const server = app.listen(4100, "127.0.0.1");
function stop() {
  server.close(() => {
    void (async () => { await app.locals.stopJobs?.(); await db.end(); })();
  });
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
