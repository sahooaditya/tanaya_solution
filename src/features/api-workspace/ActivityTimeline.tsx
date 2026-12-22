"use client";

import { useState } from "react";
import { Activity, Building2, CheckSquare2, ChevronDown, Clock3, FolderKanban, Mail, MessageSquare, Target, Users } from "lucide-react";
import type { ResourceRecord } from "@/lib/store/workspace-api";
import { ActivityOrganization } from "./ActivityOrganization";

export const activityIcons = { organizations: Building2, teams: Users, invitations: Mail, projects: FolderKanban,
  milestones: Target, tasks: CheckSquare2, comments: MessageSquare };
const labels: Record<string, string> = { organizations: "Organization", teams: "Team", invitations: "Invitation",
  projects: "Project", milestones: "Milestone", tasks: "Task", comments: "Comment" };

export function eventDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) return "Unknown date";
  const date = new Date(value.slice(0, 10) + "T12:00:00Z");
  return Number.isNaN(date.getTime()) ? "Unknown date" :
    new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

export function eventTime(value?: string) {
  const match = value?.match(/T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?/);
  if (!match) return "Time unavailable";
  const hour = Number(match[1]);
  const zone = match[3] === "Z" ? "UTC" : match[3] ? `UTC${match[3]}` : "";
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"} ${zone}`.trim();
}

export function eventLabel(record: ResourceRecord) {
  const resource = record.resource || "";
  const label = labels[resource] || "Workspace record";
  const action = record.message?.match(/\b(created|updated|deleted|sent|invited)\b/i)?.[1]?.toLowerCase();
  return { resource, title: action ? `${label} ${action}` : record.message || "Workspace activity", action };
}

export function ActivityTimeline({ records }: { records: ResourceRecord[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const groups = new Map<string, ResourceRecord[]>();
  for (const record of [...records].sort((a, b) => (b.occurredAt || "").localeCompare(a.occurredAt || ""))) {
    const date = eventDate(record.occurredAt);
    groups.set(date, [...(groups.get(date) || []), record]);
  }
  return <div className="activity-timeline">
    {Array.from(groups.entries()).map(([date, events]) => <section className="activity-day" key={date}>
      <h3><Clock3 size={15}/> {date}</h3>
      <div className="activity-events">{events.map((record) => {
        const { resource, title, action } = eventLabel(record);
        const Icon = activityIcons[resource as keyof typeof activityIcons] || Activity;
        const open = expanded === record.id;
        return <article className={`activity-event activity-event--${action || "other"}`} key={record.id}>
          <span className="activity-event-icon"><Icon size={20} strokeWidth={1.8}/></span>
          <div className="activity-event-body">
            <div className="activity-event-heading">
              <div><div className="activity-title-line"><h4>{title}</h4><ActivityOrganization record={record}/></div>
                <p>{eventTime(record.occurredAt)}</p></div>
              {action && <span className={`activity-action activity-action--${action}`}>{action}</span>}
            </div>
            <button type="button" className="activity-expand" aria-expanded={open}
              onClick={() => setExpanded(open ? null : record.id)}>
              {open ? "Hide details" : "View details"} <ChevronDown size={15} className={open ? "is-open" : ""}/>
            </button>
            {open && <dl className="activity-details">
              {[
                ["Resource", labels[resource] || resource || "Workspace"],
                ["Event time", record.occurredAt || "—"],
                ["Record ID", record.resourceId || "—"],
                ["Activity ID", record.id],
              ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>}
          </div>
        </article>;
      })}</div>
    </section>)}
  </div>;
}
