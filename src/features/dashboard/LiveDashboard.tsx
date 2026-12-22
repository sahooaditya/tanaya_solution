"use client";

import Link from "next/link";
import { useState } from "react";
import { Activity, CheckSquare2, FolderKanban, Building2, Clock, CheckCircle2 } from "lucide-react";
import { useListQuery, useUpdateMutation, resources } from "@/lib/store/workspace-api";
import { roles, type Role } from "./roles";
import { PageIntro } from "@/components/visual/PageIntro";
import { DashboardActivity } from "./DashboardActivity";
import { RoleOverview } from "./RoleOverview";

export function LiveDashboard({ role }: { role: Role }) {
  const organizations = useListQuery({ resource: "organizations", limit: 100 });
  const projects = useListQuery({ resource: "projects", limit: 100 });
  const tasks = useListQuery({ resource: "tasks", limit: 100 });
  const activity = useListQuery({ resource: "activity", page: 1, limit: 5 });
  const [update, updating] = useUpdateMutation();
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const queries = [organizations, projects, tasks, activity];
  const loading = queries.some((query) => query.isLoading);
  const failed = queries.some((query) => query.isError);
  const visible = (projects.data?.data ?? []).filter((project) =>
    (project.name ?? "").toLowerCase().includes(search.toLowerCase()));
  const organizationNames = new Map((organizations.data?.data ?? []).map((org) => [org.id, org.name]));
  const taskRecords = tasks.data?.data ?? [];
  const metrics = {
    organizations: { label: "Organizations", value: organizations.data?.meta.total, icon: Building2, color: "violet" },
    projects: { label: "Projects", value: projects.data?.meta.total, icon: FolderKanban, color: "blue" },
    tasks: { label: "Tasks", value: tasks.data?.meta.total, icon: CheckSquare2, color: "green" },
    activity: { label: "Activity events", value: activity.data?.meta.total, icon: Activity, color: "amber" },
    progress: { label: "In progress (loaded)", value: tasks.data ? taskRecords.filter((t) => t.status === "in_progress").length : undefined, icon: Clock, color: "blue" },
    done: { label: "Completed (loaded)", value: tasks.data ? taskRecords.filter((t) => t.status === "done").length : undefined, icon: CheckCircle2, color: "green" },
  };
  const metricOrder = {
    admin: ["organizations", "projects", "tasks", "activity"],
    owner: ["projects", "progress", "done", "organizations"],
    manager: ["progress", "done", "projects", "tasks"],
    member: ["progress", "done", "tasks", "projects"],
    auditor: ["activity", "organizations", "projects", "done"],
  } as const;

  async function toggleTask(id: string, done: boolean) {
    try {
      await update({ resource: "tasks", id, body: { status: done ? "todo" : "done" } }).unwrap();
      setMessage("Task updated.");
    } catch { setMessage("Could not update the task. Please try again."); }
  }

  const taskPanel = <section className="panel" id="tasks"><div className="panel-heading"><div><h2>{role === "member" ? "Work checklist" : "Task queue"}</h2><p>Loaded workspace tasks</p></div>
        <Link href="/api-workspace?resource=tasks">Manage</Link></div>
        <div className="task-list">{taskRecords.map((task) => <label className="task-row" key={task.id}>
          <input type="checkbox" checked={task.status === "done"} disabled={updating.isLoading}
            onChange={() => toggleTask(task.id, task.status === "done")}/>
          <span><strong className={task.status === "done" ? "done" : ""}>{task.title}</strong><small>{task.status?.replace("_", " ")}</small></span>
        </label>)}</div>
        {!tasks.isLoading && !taskRecords.length && <p className="empty-state">No tasks yet.</p>}
        {message && <p role="status">{message}</p>}
      </section>;
  const activityPanel = <DashboardActivity records={activity.data?.data ?? []} total={activity.data?.meta.total ?? 0}
        loading={activity.isLoading}/>;

  return <div className={`overview role-dashboard role-dashboard--${role}`} id="overview">
    <PageIntro variant="hero" eyebrow="Live workspace" title={roles[role].heading}
      description={roles[role].description}
      action={<Link className="intro-button" href="/api-workspace">Manage records <span aria-hidden="true">→</span></Link>}/>
    {loading && <p role="status">Loading workspace…</p>}
    {failed && <div className="panel" role="alert">Unable to load some workspace data.{" "}
      <button onClick={() => queries.forEach((query) => query.refetch())}>Retry</button></div>}
    <section className="stat-grid" aria-label="Workspace totals">
      {metricOrder[role].map((key) => metrics[key]).map(({ label, value, icon: Icon, color }) => <div className="stat-card" key={label}>
        <div className={`stat-icon ${color}`}><Icon size={21}/></div>
        <div className="stat-label">{label}</div><div className="stat-value">{value ?? "—"}</div>
      </div>)}
    </section>
    <RoleOverview role={role} organizations={organizations.data?.data ?? []}
      projects={projects.data?.data ?? []} tasks={taskRecords} activityTotal={activity.data?.meta.total ?? 0}/>
    {role === "member" && taskPanel}
    {role === "auditor" && activityPanel}
    <section className="panel projects-panel" id="projects">
      <div className="panel-heading table-heading"><div><h2>Projects</h2><p>Connected project records</p></div>
        <label className="search-box"><span className="sr-only">Search projects</span>
          <input placeholder="Search projects" value={search} onChange={(e) => setSearch(e.target.value)}/></label></div>
      <div className="table-scroll"><table className="project-table"><thead><tr><th>Project</th><th>Organization</th><th>Details</th></tr></thead>
        <tbody>{visible.map((project) => <tr key={project.id}><td>{project.name}</td><td>{organizationNames.get(project.organizationId ?? "") || project.organizationId || "—"}</td>
          <td><Link href="/api-workspace?resource=projects">Manage projects</Link></td></tr>)}</tbody></table></div>
      {!loading && !visible.length && <p className="empty-state">No matching projects.</p>}
      {(projects.data?.meta.total ?? 0) > 100 && <p className="empty-state">Showing the first 100 projects. Use Manage records for pagination.</p>}
    </section>
    <div className="lower-grid">
      {role !== "member" && taskPanel}
      {role !== "auditor" && activityPanel}
    </div>
    <section className="panel"><h2>Resource management</h2><div className="api-tabs resource-links">
      {resources.map((resource) => <Link key={resource} href={`/api-workspace?resource=${resource}`}>{resource}</Link>)}
    </div></section>
  </div>;
}
