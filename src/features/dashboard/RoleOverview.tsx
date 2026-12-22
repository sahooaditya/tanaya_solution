"use client";

import { Activity, Building2, CheckCircle2, ClipboardList, FolderKanban, Layers3 } from "lucide-react";
import type { ResourceRecord } from "@/lib/store/workspace-api";
import type { Role } from "./roles";

const focus = {
  admin: { title: "Organization directory", subtitle: "Workspace organizations", icon: Building2 },
  owner: { title: "Portfolio by organization", subtitle: "Projects grouped by workspace", icon: Layers3 },
  manager: { title: "Delivery board", subtitle: "Task distribution across the portfolio", icon: ClipboardList },
  member: { title: "Task progress", subtitle: "Task progress in the workspace", icon: CheckCircle2 },
  auditor: { title: "Review workspace", subtitle: "Records available for review", icon: Activity },
} as const;

export function RoleOverview({ role, organizations, projects, tasks, activityTotal }: {
  role: Role; organizations: ResourceRecord[]; projects: ResourceRecord[];
  tasks: ResourceRecord[]; activityTotal: number;
}) {
  const { title, subtitle, icon: Icon } = focus[role];
  const count = (status: string) => tasks.filter((task) => task.status === status).length;
  const groups = [
    { label: "To do", value: count("todo"), color: "todo" },
    { label: "In progress", value: count("in_progress"), color: "progress" },
    { label: "Completed", value: count("done"), color: "done" },
  ];
  return <section className={`panel role-summary role-summary--${role}`} aria-label={title}>
    <div className="role-summary-heading">
      <span className="role-summary-icon"><Icon size={21}/></span>
      <div><div className="eyebrow">ROLE OVERVIEW</div><h2>{title}</h2><p>{subtitle}</p></div>
    </div>
    {(role === "admin" || role === "owner") && <div className="role-summary-grid">
      {organizations.slice(0, 6).map((org) => <div className="role-summary-tile" key={org.id}>
        <Building2 size={17}/><strong>{org.name || "Organization"}</strong>
        {role === "owner" && <small>{projects.filter((p) => p.organizationId === org.id).length} loaded projects</small>}
      </div>)}
      {!organizations.length && <p className="empty-state">No organizations loaded.</p>}
      {organizations.length > 6 && <a className="role-summary-tile" href="/api-workspace?resource=organizations">View organizations</a>}
    </div>}
    {(role === "manager" || role === "member") && <div className="role-summary-grid">
      {groups.map((group) => <a className={`role-summary-tile role-summary-${group.color}`} href="#tasks" key={group.label}>
        <small>{group.label}</small><strong>{group.value}</strong>
      </a>)}
    </div>}
    {role === "auditor" && <div className="role-summary-grid">
      <a className="role-summary-tile" href="#activity"><Activity size={17}/><strong>{activityTotal} activity events</strong><small>Review activity feed</small></a>
      <a className="role-summary-tile" href="#projects"><FolderKanban size={17}/><strong>{projects.length} loaded projects</strong><small>Review project records</small></a>
    </div>}
  </section>;
}
