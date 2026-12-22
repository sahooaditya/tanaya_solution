import { randomUUID } from "node:crypto";
import type { Database } from "../repositories/postgres-repository";
import type { Job } from "./job-queue";

export class PersistentJobQueue {
  private timer?: ReturnType<typeof setInterval>;
  private running: Promise<void> | null = null;
  private stopped = false;

  constructor(private db: Database, private run: () => Promise<unknown>) {}

  start() {
    if (this.timer) return;
    this.stopped = false;
    this.timer = setInterval(() => this.wake(), 1000);
    this.timer.unref();
    this.wake();
  }

  async stop() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    await this.running;
  }

  async enqueue(): Promise<Job> {
    const result = await this.db.query(
      "INSERT INTO background_jobs(kind) VALUES ('project-summary') RETURNING *",
    );
    const job = this.map(result.rows[0]);
    this.wake();
    return job;
  }

  async get(id: string): Promise<Job | undefined> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
    const result = await this.db.query("SELECT * FROM background_jobs WHERE id = $1", [id]);
    return result.rows[0] && this.map(result.rows[0]);
  }

  private map(row: unknown): Job {
    const r = row as { id: string; status: Job["status"]; created_at: Date | string;
      finished_at?: Date | string | null; result?: unknown; error?: string | null };
    const iso = (value: Date | string) => new Date(value).toISOString();
    return { id: r.id, status: r.status, createdAt: iso(r.created_at),
      ...(r.finished_at ? { finishedAt: iso(r.finished_at) } : {}),
      ...(r.result != null ? { result: r.result } : {}), ...(r.error ? { error: r.error } : {}) };
  }

  private wake() {
    if (!this.timer || this.stopped || this.running) return;
    this.running = this.drain().catch(() => {
      // A later poll retries when the database is available.
    }).finally(() => { this.running = null; });
  }

  private async drain() {
    while (!this.stopped) {
      await this.db.query(`UPDATE background_jobs SET status = 'failed', finished_at = now(),
        error = 'Job recovery limit reached.', lease_token = NULL, lease_until = NULL
        WHERE status = 'running' AND lease_until < now() AND attempts >= 3`);
      const token = randomUUID();
      const claimed = await this.db.query(`WITH next AS (
        SELECT id FROM background_jobs
        WHERE attempts < 3 AND (status = 'queued' OR (status = 'running' AND lease_until < now()))
        ORDER BY created_at, id FOR UPDATE SKIP LOCKED LIMIT 1
      ) UPDATE background_jobs j SET status = 'running', attempts = attempts + 1,
        lease_token = $1, lease_until = now() + interval '60 seconds'
        FROM next WHERE j.id = next.id
        RETURNING j.id, jsonb_build_object('attempts', j.attempts) AS payload`, [token]);
      const row = claimed.rows[0];
      if (!row) return;
      try {
        const result = await this.run();
        await this.db.query(`UPDATE background_jobs SET status = 'completed', result = $3::jsonb,
          finished_at = now(), error = NULL, lease_token = NULL, lease_until = NULL
          WHERE id = $1 AND lease_token = $2`, [row.id, token, JSON.stringify(result)]);
      } catch {
        await this.db.query(`UPDATE background_jobs SET status = $3, error = 'The report could not be generated.',
          finished_at = CASE WHEN $3 = 'failed' THEN now() ELSE NULL END,
          lease_token = NULL, lease_until = NULL WHERE id = $1 AND lease_token = $2`,
        [row.id, token, (row.payload as { attempts: number }).attempts >= 3 ? "failed" : "queued"]);
      }
    }
  }
}
