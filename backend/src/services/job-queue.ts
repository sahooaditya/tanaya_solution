import { randomUUID } from "node:crypto";

export type Job = {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  createdAt: string;
  finishedAt?: string;
  result?: unknown;
  error?: string;
};

// Single-process FIFO queue. Jobs are retained in memory until the process exits.
export class JobQueue {
  private jobs = new Map<string, Job>();
  private pending: { job: Job; run: () => Promise<unknown> }[] = [];
  private working = false;

  enqueue(run: () => Promise<unknown>): Job {
    const job: Job = { id: randomUUID(), status: "queued", createdAt: new Date().toISOString() };
    this.jobs.set(job.id, job);
    this.pending.push({ job, run });
    queueMicrotask(() => { void this.drain(); });
    return { ...job };
  }

  get(id: string): Job | undefined {
    const job = this.jobs.get(id);
    return job && { ...job };
  }

  private async drain() {
    if (this.working) return;
    this.working = true;
    try {
      for (let next = this.pending.shift(); next; next = this.pending.shift()) {
        next.job.status = "running";
        try {
          next.job.result = await next.run();
          next.job.status = "completed";
        } catch {
          next.job.status = "failed";
          next.job.error = "The report could not be generated.";
        }
        next.job.finishedAt = new Date().toISOString();
      }
    } finally {
      this.working = false;
    }
  }
}
