import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import type { Database } from "../../src/repositories/postgres-repository";
import { PersistentJobQueue } from "../../src/services/persistent-job-queue";

test("jobs and results survive worker replacement and interrupted jobs recover", async () => {
  const pg = new PGlite();
  const db: Database = {
    async query(sql, values) {
      const result = await pg.query<{ id: string; payload: object }>(sql, values);
      return { rows: result.rows, rowCount: result.affectedRows ?? result.rows.length };
    },
    async end() {},
  };
  let worker: PersistentJobQueue | undefined;
  try {
    await pg.exec(await readFile(new URL("../../database/migrations/006_background_jobs.sql", import.meta.url), "utf8"));
    const first = new PersistentJobQueue(db, async () => ({ totalTasks: 2 }));
    const job = await first.enqueue();
    await first.stop();
    await pg.query("UPDATE background_jobs SET status='running', attempts=1, lease_until=now()-interval '1 second' WHERE id=$1", [job.id]);
    worker = new PersistentJobQueue(db, async () => ({ totalTasks: 2 }));
    worker.start();
    let result = await worker.get(job.id);
    for (let i = 0; i < 100 && result?.status !== "completed"; i++) {
      await new Promise(resolve => setTimeout(resolve, 20));
      result = await worker.get(job.id);
    }
    assert.equal(result?.status, "completed");
    assert.deepEqual(result?.result, { totalTasks: 2 });
    await worker.stop();
    worker = new PersistentJobQueue(db, async () => ({}));
    assert.deepEqual((await worker.get(job.id))?.result, { totalTasks: 2 });
  } finally {
    await worker?.stop();
    await pg.close();
  }
});
