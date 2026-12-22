import { access, readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { fetchLiveReport } from "./live-data";
import { fetchAnalyticsReport } from "./analytics-data";
import { PageIntro } from "@/components/visual/PageIntro";

export const dynamic = "force-dynamic";

type ProjectReport = {
  project_id: string;
  project_name?: string | null;
  organization_id?: string | null;
  organization_name?: string | null;
  total_tasks: number;
  completed: number;
  open_tasks: number;
  overdue: number;
  completion_rate: number;
  activity_events: number;
};

type Report = {
  projects: ProjectReport[];
  summary: { as_of: string; total_tasks: number; completed: number; open_tasks: number; overdue: number };
};

type TaskReport = {
  task_id: string;
  task_title: string | null;
  project_id: string;
  project_name: string | null;
  organization_name?: string | null;
  status: string;
  due_date: string | null;
};

type OrganizationCatalog = {
  organizations: {
    organization_id: string;
    organization_name: string;
    projects: { project_id: string; project_name: string }[];
  }[];
};

async function loadCatalog(sample: boolean, verified: boolean): Promise<OrganizationCatalog | null> {
  if (sample) return null;
  try {
    const file = path.join(process.cwd(), "processing", "reports",
      ...(verified ? ["live-verified"] : []), "organizations.json");
    const catalog = JSON.parse(await readFile(file, "utf8")) as OrganizationCatalog;
    if (!Array.isArray(catalog.organizations) || !catalog.organizations.every((org) =>
      typeof org.organization_id === "string" && typeof org.organization_name === "string" &&
      Array.isArray(org.projects) && org.projects.every((project) =>
        typeof project.project_id === "string" && typeof project.project_name === "string"))) return null;
    return catalog;
  } catch { return null; }
}

async function loadTasks(report: Report, sample: boolean, verified: boolean): Promise<{ tasks: TaskReport[]; sample: boolean }> {
  const root = path.join(process.cwd(), "processing");
  let file = sample ? path.join(root, "samples", "report", "tasks.jsonl") :
    path.join(root, "reports", ...(verified ? ["live-verified"] : []), "tasks.jsonl");
  if (!sample && report.projects.length && report.projects.every((p) => p.project_id === "p1" || p.project_id === "p2")) {
    try {
      await access(file);
    } catch {
      file = path.join(root, "samples", "report", "tasks.jsonl");
      sample = true;
    }
  }
  try {
    await access(file);
  } catch {
    return { tasks: [], sample };
  }
  const input = createReadStream(file, { encoding: "utf8" });
  const lines = createInterface({ input, crlfDelay: Infinity });
  input.on("error", () => lines.close());
  const tasks: TaskReport[] = [];
  try {
    for await (const line of lines) {
      const task = JSON.parse(line) as TaskReport;
      if (typeof task.task_id === "string" && typeof task.project_id === "string" && typeof task.status === "string") {
        tasks.push(task);
      }
      if (tasks.length >= 200) break;
    }
  } catch {
    return { tasks: [], sample };
  } finally {
    lines.close();
    input.destroy();
  }
  return { tasks, sample };
}

function isReport(value: unknown): value is Report {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<Report>;
  const numbers = (item: object, fields: string[]) =>
    fields.every((field) => typeof (item as Record<string, unknown>)[field] === "number" &&
      Number.isFinite((item as Record<string, number>)[field]));
  return !!report.summary && typeof report.summary.as_of === "string" &&
    numbers(report.summary, ["total_tasks", "completed", "open_tasks", "overdue"]) &&
    Array.isArray(report.projects) && report.projects.every((project) =>
      project && typeof project.project_id === "string" &&
      (project.project_name == null || typeof project.project_name === "string") &&
      (project.organization_id == null || typeof project.organization_id === "string") &&
      (project.organization_name == null || typeof project.organization_name === "string") &&
      numbers(project, ["total_tasks", "completed", "open_tasks", "overdue", "completion_rate", "activity_events"]));
}

async function resolveProjectNames(report: Report): Promise<Report> {
  if (report.projects.every((project) => project.project_name)) return report;
  const names = new Map<string, string>();
  const missing = report.projects.filter((project) => !project.project_name);
  if (missing.every((project) => project.project_id === "p1" || project.project_id === "p2")) {
    // Older sample reports contain only synthetic IDs.
    try {
      const sample: Report = JSON.parse(await readFile(
        path.join(process.cwd(), "processing", "samples", "report", "report.json"), "utf8"));
      for (const project of sample.projects) {
        if (project.project_name) names.set(project.project_id, project.project_name);
      }
    } catch { /* Keep IDs when sample labels are unavailable. */ }
  } else {
    // Older generated reports can resolve names from the current project catalog.
    try {
      const base = (process.env.WORKSPHERE_API_URL || "http://localhost:4000").replace(/\/$/, "");
      const api = base.endsWith("/api/v1") ? base : `${base}/api/v1`;
      const signal = AbortSignal.timeout(2000);
      let page = 1;
      let count = 0;
      while (true) {
        const response = await fetch(`${api}/projects?page=${page}&limit=100`, { cache: "no-store", signal });
        if (!response.ok) break;
        const result = await response.json();
        if (!Array.isArray(result.data) || typeof result.meta?.total !== "number" || !result.data.length) break;
        for (const project of result.data) {
          if (typeof project.id === "string" && typeof project.name === "string") names.set(project.id, project.name);
        }
        count += result.data.length;
        if (count >= result.meta.total) break;
        page++;
      }
    } catch { /* Existing IDs remain visible if the API is unavailable. */ }
  }
  return { ...report, projects: report.projects.map((project) => ({
    ...project, project_name: project.project_name || names.get(project.project_id),
  })) };
}

async function loadReport(): Promise<{ report: Report | null; sample: boolean; verified: boolean }> {
  const root = path.join(process.cwd(), "processing");
  let sample = false;
  let verified = false;
  try {
    let content: string;
    try {
      content = await readFile(path.join(root, "reports", "live-verified", "report.json"), "utf8");
      verified = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      try {
        content = await readFile(path.join(root, "reports", "report.json"), "utf8");
      } catch (reportError) {
        if ((reportError as NodeJS.ErrnoException).code !== "ENOENT") throw reportError;
        sample = true;
        content = await readFile(path.join(root, "samples", "report", "report.json"), "utf8");
      }
    }
    const parsed: unknown = JSON.parse(content);
    return { report: isReport(parsed) ? parsed : null, sample, verified };
  } catch {
    return { report: null, sample, verified };
  }
}

export default async function ProcessingReports() {
  const analytics = await fetchAnalyticsReport();
  const live = analytics ?? await fetchLiveReport();
  const loaded = live ? { report: live.report, sample: false, verified: false } : await loadReport();
  const { sample, verified } = loaded;
  const report = loaded.report ? await resolveProjectNames(loaded.report) : null;
  const taskData = live ? { tasks: live.tasks.slice(0, 200), sample: false } :
    report ? await loadTasks(report, sample, verified) : null;
  const catalog = live?.catalog ?? (report ? await loadCatalog(sample, verified) : null);
  const groups = new Map<string, { name: string; projects: ProjectReport[] }>();
  for (const org of catalog?.organizations ?? []) {
    groups.set(org.organization_id, { name: org.organization_name, projects: [] });
  }
  for (const project of report?.projects ?? []) {
    const key = project.organization_id || "unknown";
    const group = groups.get(key) ?? { name: project.organization_name || project.organization_id || "Organization not included", projects: [] };
    group.projects.push(project);
    groups.set(key, group);
  }
  for (const org of catalog?.organizations ?? []) {
    const group = groups.get(org.organization_id)!;
    for (const project of org.projects) {
      if (!group.projects.some((item) => item.project_id === project.project_id)) {
        group.projects.push({ ...project, organization_id: org.organization_id, organization_name: org.organization_name,
          total_tasks: 0, completed: 0, open_tasks: 0, overdue: 0, completion_rate: 0, activity_events: 0 });
      }
    }
  }
  return (
    <WorkspaceShell role="manager">
      <section className="processing-reports">
        <PageIntro eyebrow="Analytics" title="Processing reports"
          description="Explore productivity, project activity and overdue work by organization."/>
        {!report ? (
          <p role="status">Report could not be read. Generate processing/reports/report.json and refresh.</p>
        ) : (
          <>
            <p className="processing-source">{analytics ? "FastAPI live analytics" : live ? "Live workspace data" : verified ? "Verified database snapshot" : sample ? "Sample report" : "Generated report"} · As of {report.summary.as_of}</p>
            {!live && <p>Live workspace data is unavailable. Showing the saved report.</p>}
            <div className="processing-cards">
              {([
                ["Total tasks", report.summary.total_tasks],
                ["Completed", report.summary.completed],
                ["Open tasks", report.summary.open_tasks],
                ["Overdue", report.summary.overdue],
              ] as const).map(([label, value]) => (
                <article key={label}><span>{label}</span><strong>{value}</strong></article>
              ))}
            </div>
            {analytics && <div className="processing-table">
              <h2>Project workload</h2>
              <div className="processing-table-scroll">
                <table>
                  <thead><tr><th>Project</th><th>To do</th><th>In progress</th><th>Done</th><th>Overdue</th></tr></thead>
                  <tbody>{analytics.workload.map((row) => <tr key={row.project_id}>
                    <td>{row.project_name}</td><td>{row.todo}</td><td>{row.in_progress}</td>
                    <td>{row.done}</td><td>{row.overdue}</td>
                  </tr>)}</tbody>
                </table>
              </div>
            </div>}
            <div className="processing-table">
              <h2>Project breakdown</h2>
              {groups.size === 0 ? <p>No organizations in this report.</p> : Array.from(groups.entries()).map(([key, group]) => (
                <div className="processing-table-scroll" key={key}>
                  <h3>Organization · {group.name}</h3>
                  {group.projects.length === 0 ? <p>No projects in this organization.</p> : <table>
                    <thead><tr><th>Project name</th><th>Tasks</th><th>Completed</th><th>Overdue</th><th>Completion</th><th>{live ? "Task snapshots" : "Events"}</th></tr></thead>
                    <tbody>{group.projects.map((project) => (
                      <tr key={project.project_id}>
                        <td>{project.project_name || project.project_id}</td><td>{project.total_tasks}</td><td>{project.completed}</td>
                        <td>{project.overdue}</td><td>{(project.completion_rate * 100).toFixed(1)}%</td>
                        <td>{project.activity_events}</td>
                      </tr>
                    ))}</tbody>
                  </table>}
                </div>
              ))}
            </div>
            <div className="processing-table">
              <h2>Task breakdown</h2>
              {!taskData?.tasks.length ? (
                <p>Generate the report again to include task names.</p>
              ) : (
                <>
                  <p>{taskData.sample ? "Sample tasks" : "Report tasks"} · Showing up to 200 tasks</p>
                  <div className="processing-table-scroll">
                    <table>
                      <thead><tr><th>Task</th><th>Organization</th><th>Project name</th><th>Status</th><th>Due date</th></tr></thead>
                      <tbody>{taskData.tasks.map((task) => (
                        <tr key={task.task_id}>
                          <td>{task.task_title || task.task_id}</td>
                          <td>{task.organization_name || "—"}</td>
                          <td>{task.project_name || task.project_id}</td>
                          <td>{task.status.replaceAll("_", " ")}</td>
                          <td>{task.due_date || "—"}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </section>
    </WorkspaceShell>
  );
}
