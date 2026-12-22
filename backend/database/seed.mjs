import "../load-env.cjs";
import pg from "pg";
import { readFile } from "node:fs/promises";

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL before seeding.");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(await readFile(new URL("./seeds/demo.sql", import.meta.url), "utf8"));
  console.log("Synthetic demo data loaded.");
} finally {
  await client.end();
}

