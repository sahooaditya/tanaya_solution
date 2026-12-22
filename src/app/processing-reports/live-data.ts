type Organization = { id: string; name: string };
type Project = { id: string; name: string; organizationId: string };
type Task = { id: string; title: string; projectId: string; status: string; dueDate?: string };

export function buildLiveReport(organizations: Organization[], projects: Project[], tasks: Task[], today: string) {
  const orgNames = new Map(organizations.map((org) => [org.id, org.name]));
  const projectMap = new Map(projects.map((project) => [project.id, project]));
  const totals = new Map<string, { total: number; done: number; overdue: number }>();
  const taskRows = tasks.map((task) => {
    const project = projectMap.get(task.projectId);
    if (!project) throw new Error("Project missing from catalog.");
    const counts = totals.get(project.id) ?? { total: 0, done: 0, overdue: 0 };
    counts.total++;
    if (task.status === "done") counts.done++;
    if (task.status !== "done" && task.dueDate && task.dueDate < today) counts.overdue++;
    totals.set(project.id, counts);
    return { task_id: task.id, task_title: task.title, project_id: project.id, project_name: project.name,
      organization_name: orgNames.get(project.organizationId) ?? null, status: task.status, due_date: task.dueDate ?? null };
  });
  const projectRows = projects.map((project) => {
    const counts = totals.get(project.id) ?? { total: 0, done: 0, overdue: 0 };
    return { project_id: project.id, project_name: project.name, organization_id: project.organizationId,
      organization_name: orgNames.get(project.organizationId) ?? null, total_tasks: counts.total,
      completed: counts.done, open_tasks: counts.total - counts.done, overdue: counts.overdue,
      completion_rate: counts.total ? counts.done / counts.total : 0, activity_events: counts.total };
  });
  const completed = tasks.filter((task) => task.status === "done").length;
  return {
    report: { projects: projectRows, summary: { as_of: today, total_tasks: tasks.length, completed,
      open_tasks: tasks.length - completed, overdue: projectRows.reduce((sum, project) => sum + project.overdue, 0) } },
    tasks: taskRows,
    catalog: { organizations: organizations.map((org) => ({ organization_id: org.id, organization_name: org.name,
      projects: projects.filter((project) => project.organizationId === org.id)
        .map((project) => ({ project_id: project.id, project_name: project.name })) })) },
  };
}

export async function fetchLiveReport() {
  try {
    const base = (process.env.WORKSPHERE_API_URL || "http://localhost:4000").replace(/\/$/, "");
    const api = base.endsWith("/api/v1") ? base : `${base}/api/v1`;
    const signal = AbortSignal.timeout(5000);
    async function list(resource: string) {
      const items: Record<string, unknown>[] = [];
      for (let page = 1; ; page++) {
        const response = await fetch(`${api}/${resource}?page=${page}&limit=100`, { cache: "no-store", signal });
        if (!response.ok) throw new Error("API unavailable.");
        const result = await response.json();
        if (!Array.isArray(result.data) || typeof result.meta?.total !== "number") throw new Error("Invalid response.");
        items.push(...result.data);
        if (items.length >= result.meta.total) return items;
        if (!result.data.length) throw new Error("Incomplete response.");
      }
    }
    const [organizations, projects, tasks] = await Promise.all([list("organizations"), list("projects"), list("tasks")]);
    const text = (value: unknown): string => {
      if (typeof value !== "string" || !value) throw new Error("Invalid record.");
      return value;
    };
    return buildLiveReport(
      organizations.map((o) => ({ id: text(o.id), name: text(o.name) })),
      projects.map((p) => ({ id: text(p.id), name: text(p.name), organizationId: text(p.organizationId) })),
      tasks.map((t) => ({ id: text(t.id), title: text(t.title), projectId: text(t.projectId),
        status: text(t.status), dueDate: typeof t.dueDate === "string" ? t.dueDate : undefined })),
      new Date().toISOString().slice(0, 10),
    );
  } catch { return null; }
}
