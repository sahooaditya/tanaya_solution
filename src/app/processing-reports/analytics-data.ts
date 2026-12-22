import type { buildLiveReport } from "./live-data";

type Workload = {
  project_id: string;
  project_name: string;
  organization_id: string;
  total_tasks: number;
  todo: number;
  in_progress: number;
  done: number;
  overdue: number;
};

export type AnalyticsReport = ReturnType<typeof buildLiveReport> & { workload: Workload[] };

export async function fetchAnalyticsReport(): Promise<AnalyticsReport | null> {
  try {
    const base = (process.env.WORKSPHERE_ANALYTICS_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
    const response = await fetch(`${base}/api/v1/analytics/dashboard`, {
      cache: "no-store", signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const numbers = (value: unknown, keys: string[]) => !!value && typeof value === "object" &&
      keys.every((key) => typeof (value as Record<string, unknown>)[key] === "number" &&
        Number.isFinite((value as Record<string, number>)[key]));
    if (typeof data?.report?.summary?.as_of !== "string" ||
      !numbers(data.report.summary, ["total_tasks", "completed", "open_tasks", "overdue"]) ||
      !Array.isArray(data.report.projects) || !data.report.projects.every((p: Record<string, unknown>) =>
        typeof p.project_id === "string" && numbers(p, ["total_tasks", "completed", "open_tasks", "overdue", "completion_rate", "activity_events"])) ||
      !Array.isArray(data.tasks) || !data.tasks.every((t: Record<string, unknown>) =>
        typeof t.task_id === "string" && typeof t.project_id === "string" && typeof t.status === "string") ||
      !Array.isArray(data.catalog?.organizations) || !data.catalog.organizations.every((o: Record<string, unknown>) =>
        typeof o.organization_id === "string" && typeof o.organization_name === "string" && Array.isArray(o.projects)) ||
      !Array.isArray(data.workload) || !data.workload.every((w: Record<string, unknown>) =>
        typeof w.project_id === "string" && typeof w.project_name === "string" &&
        numbers(w, ["total_tasks", "todo", "in_progress", "done", "overdue"]))) return null;
    return data as AnalyticsReport;
  } catch { return null; }
}
