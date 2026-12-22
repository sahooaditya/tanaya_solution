"use client";

import { useEffect, useState } from "react";

type Job = {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  error?: string;
  result?: { totalTasks: number; projects: { projectId: string; name: string; total: number; completed: number }[] };
};

export function JobPanel() {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const active = job?.status === "queued" || job?.status === "running";

  useEffect(() => {
    if (!job || !active) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch(`/api/v1/jobs/${job!.id}`, { cache: "no-store" });
        if (!response.ok) throw new Error();
        const result = await response.json() as { data: Job };
        if (!cancelled) { setJob(result.data); setError(""); }
      } catch {
        if (!cancelled) { setError("Could not retrieve the job status."); setJob(null); }
      }
    }
    timer = setTimeout(() => { void poll(); }, 750);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [job, active]);

  async function start() {
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/v1/jobs/project-summary", { method: "POST" });
      if (!response.ok) throw new Error();
      const result = await response.json() as { data: Job };
      setJob(result.data);
    } catch { setError("Could not start the report. Check the backend."); }
    finally { setSubmitting(false); }
  }

  return <section className="panel">
    <h2>Project summary job</h2>
    <p>Run a background calculation of task totals and completion by project.</p>
    <button className="primary-button" disabled={submitting || active} onClick={() => void start()}>
      {submitting ? "Starting…" : "Generate summary"}
    </button>
    {error && <p role="alert">{error}</p>}
    {job && <div role="status">
      <p>Job status · <strong>{job.status}</strong></p>
      {job.error && <p>{job.error}</p>}
      {job.result && <>
        <p>Total tasks · {job.result.totalTasks}</p>
        {job.result.projects.map(project => <p key={project.projectId}>
          {project.name} · {project.completed} of {project.total} completed
        </p>)}
      </>}
    </div>}
  </section>;
}
