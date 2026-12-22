require("../load-env.cjs");

import { createApp } from "./app";
import { getPort } from "./config";
import { createDatabase } from "./repositories/postgres-repository";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("Set DATABASE_URL before starting the API.");
    process.exitCode = 1;
    return;
  }
  const db = createDatabase(process.env.DATABASE_URL);
  try {
    const connection = await db.query(`SELECT current_database() AS id,
      jsonb_build_object('organizations', (SELECT count(*)::int FROM public.organizations)) AS payload`);
    const info = connection.rows[0];
    console.log(`Connected to PostgreSQL database ${info.id}; organizations: ${(info.payload as { organizations: number }).organizations}`);
    await db.query("SELECT email_delivery_status FROM public.invitations LIMIT 1");
    await db.query("SELECT id FROM public.background_jobs LIMIT 1");
  } catch {
    console.error("Database unavailable or migrations missing. Check DATABASE_URL and run npm run db:migrate.");
    await db.end();
    process.exitCode = 1;
    return;
  }
  const port = getPort();
  const app = createApp(db);
  const server = app.listen(port, () => console.log(`WorkSphere API listening on http://localhost:${port}`));
  function stop() {
    void (async () => {
      await app.locals.stopJobs?.();
      server.close(() => { void db.end().then(() => process.exit(0)); });
      server.closeAllConnections();
    })();
  }
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
void main();

