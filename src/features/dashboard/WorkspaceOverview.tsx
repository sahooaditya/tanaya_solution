"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare2,
  CircleDot,
  FolderKanban,
  Plus,
  Search,
  TrendingUp,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ProjectDraftForm } from "@/features/projects/ProjectDraftForm";
import { ProgressChart } from "./ProgressChart";
import { roles, type Role } from "./roles";
import { roleViews } from "./view-model";
import type { OverviewProject, OverviewTask } from "./overview-data";

export function WorkspaceOverview({
  role,
  initialData,
}: {
  role: Role;
  initialData: { projects: OverviewProject[]; tasks: OverviewTask[] };
}) {
  const [projects, setProjects] = useState(initialData.projects);
  const [tasks, setTasks] = useState(initialData.tasks);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<OverviewProject | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const visible = projects.filter((project) =>
    project.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const onTrack = projects.filter((p) => p.status === "On track").length;
  const atRisk = projects.filter((p) => p.status === "At risk").length;
  const planning = projects.length - onTrack - atRisk;
  const trackEnd = projects.length ? (onTrack / projects.length) * 100 : 0;
  const riskEnd = projects.length ? ((onTrack + atRisk) / projects.length) * 100 : 0;
  const completed = tasks.filter((task) => task.done).length;
  const average = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0;
  const stats = [
    {
      label: "Projects",
      value: projects.length,
      icon: FolderKanban,
      color: "violet",
      note: "In workspace",
    },
    {
      label: "Open tasks",
      value: tasks.length - completed,
      icon: CheckSquare2,
      color: "blue",
      note: "To be completed",
    },
    {
      label: "At risk",
      value: atRisk,
      icon: AlertTriangle,
      color: "amber",
      note: "Need attention",
    },
    {
      label: "Avg. progress",
      value: average + "%",
      icon: TrendingUp,
      color: "green",
      note: "Across projects",
    },
  ];
  function addProject(name: string) {
    setProjects((current) => [
      ...current,
      {
        id: "draft-" + (current.length + 1),
        name,
        status: "Planning",
        progress: 0,
        team: "Unassigned",
        due: "—",
        initials: "NA",
        color: "violet",
      },
    ]);
    setEvents((current) => ["Created project draft: " + name, ...current]);
    setCreating(false);
    setQuery("");
  }
  function toggleTask(task: OverviewTask) {
    setTasks((current) =>
      current.map((item) => (item.id === task.id ? { ...item, done: !item.done } : item)),
    );
    setEvents((current) => [(task.done ? "Reopened: " : "Completed: ") + task.title, ...current]);
  }
  return (
    <div id="overview" className="overview">
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE OVERVIEW</div>
          <h1>{roles[role].heading}</h1>
          <p>{roles[role].description}</p>
        </div>
        {roleViews[role].canAddDraft && (
          <button className="primary-button" onClick={() => setCreating(true)}>
            <Plus size={18} /> New project
          </button>
        )}
      </div>
      <section className="panel role-focus" aria-label={roleViews[role].focusTitle}>
        <div className="panel-heading">
          <div><div className="eyebrow">{roles[role].title.toUpperCase()}</div><h2>{roleViews[role].focusTitle}</h2></div>
        </div>
        <div className="role-focus-items">
          {roleViews[role].focusItems.map((item) => <div key={item}><CircleDot size={16} />{item}</div>)}
        </div>
      </section>
      <section className="stat-grid" aria-label="Workspace metrics">
        {stats.map(({ label, value, icon: Icon, color, note }) => (
          <div className="stat-card" key={label}>
            <div className={`stat-icon ${color}`}>
              <Icon size={21} strokeWidth={1.8} />
            </div>
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
            <div className="stat-note">{note}</div>
          </div>
        ))}
      </section>
      <div className="analytics-grid">
        <ProgressChart />
        <section className="panel status-panel" aria-labelledby="status-title">
          <div className="panel-heading">
            <div>
              <h2 id="status-title">Project status</h2>
              <p>Current distribution</p>
            </div>
          </div>
          <div
            className="donut"
            style={{
              background: projects.length
                ? `conic-gradient(#7053e5 0% ${trackEnd}%, #f4ad45 ${trackEnd}% ${riskEnd}%, #c9c5e4 ${riskEnd}% 100%)`
                : "#e7e5f0",
            }}
          >
            <div>
              <strong>{projects.length}</strong>
              <span>Projects</span>
            </div>
          </div>
          <div className="legend">
            {[
              ["On track", onTrack, "purple"],
              ["At risk", atRisk, "orange"],
              ["Planning", planning, "lavender"],
            ].map(([label, count, color]) => (
              <div key={label}>
                <span className={`legend-dot ${color}`} />
                {label}
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section id="projects" className="panel projects-panel" aria-labelledby="projects-title">
        <div className="panel-heading table-heading">
          <div>
            <h2 id="projects-title">{roles[role].section}</h2>
            <p>Monitor your workspace portfolio</p>
          </div>
          <label className="search-box">
            <Search size={17} />
            <span className="sr-only">Search projects</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects"
            />
          </label>
        </div>
        <div className="table-scroll">
          <table className="project-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Team</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => (
                <tr key={project.id}>
                  <td>
                    <button className="project-link" onClick={() => setSelected(project)}>
                      <span className={`team-avatar ${project.color}`}>{project.initials}</span>
                      {project.name}
                    </button>
                  </td>
                  <td>
                    <span
                      className={`status-pill ${project.status.toLowerCase().replace(" ", "-")}`}
                    >
                      {project.status}
                    </span>
                  </td>
                  <td>
                    <div className="progress-cell">
                      <span className="progress-track">
                        <i style={{ width: project.progress + "%" }} />
                      </span>
                      <b>{project.progress}%</b>
                    </div>
                  </td>
                  <td>{project.team}</td>
                  <td>{project.due}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <p className="empty-state" role="status">
            No projects match your search.
          </p>
        )}
      </section>
      <div className="lower-grid">
        <section id="tasks" className="panel" aria-labelledby="tasks-title">
          <div className="panel-heading">
            <div>
              <h2 id="tasks-title">Task queue</h2>
              <p>
                {completed} of {tasks.length} completed
              </p>
            </div>
          </div>
          <div className="task-list">
            {tasks.map((task) => (
              <label className="task-row" key={task.id}>
                <input type="checkbox" checked={task.done} onChange={() => toggleTask(task)} />
                <span>
                  <strong className={task.done ? "done" : ""}>{task.title}</strong>
                  <small>{projects.find((p) => p.id === task.projectId)?.name}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
        <section id="activity" className="panel" aria-labelledby="activity-title">
          <div className="panel-heading">
            <div>
              <h2 id="activity-title">Activity</h2>
              <p>Recent workspace updates</p>
            </div>
          </div>
          <div className="activity-list">
            {[...events, "Workspace preview opened"].map((event, i) => (
              <div className="activity-row" key={event + i}>
                {i === 0 ? <CheckCircle2 size={19} /> : <CircleDot size={19} />}
                <span>{event}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      {creating && (
        <Modal title="New project draft" onClose={() => setCreating(false)}>
          <p className="modal-description">Create a local draft in this workspace preview.</p>
          <ProjectDraftForm existingNames={projects.map((p) => p.name)} onAdd={addProject} />
        </Modal>
      )}
      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <dl className="project-details">
            <dt>Status</dt>
            <dd>{selected.status}</dd>
            <dt>Progress</dt>
            <dd>{selected.progress}%</dd>
            <dt>Team</dt>
            <dd>{selected.team}</dd>
            <dt>Due</dt>
            <dd>{selected.due}</dd>
          </dl>
        </Modal>
      )}
    </div>
  );
}
