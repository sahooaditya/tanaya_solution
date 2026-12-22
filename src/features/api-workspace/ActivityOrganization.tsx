"use client";

import { useEffect, useState } from "react";
import type { ResourceRecord } from "@/lib/store/workspace-api";

const names = new Map<string, { expires: number; request: Promise<string | null> }>();
const related = new Set(["teams", "invitations", "projects", "milestones", "tasks", "comments"]);

async function readRecord(resource: string, id: string): Promise<ResourceRecord | null> {
  try {
    const response = await fetch(`/api/v1/${resource}/${encodeURIComponent(id)}`);
    if (!response.ok) return null;
    return (await response.json() as { data: ResourceRecord }).data;
  } catch { return null; }
}

async function organizationId(record: ResourceRecord): Promise<string | undefined> {
  if (record.organizationId) return record.organizationId;
  if (record.resource === "organizations") return record.resourceId;
  if (!record.resource || !related.has(record.resource) || !record.resourceId) return;
  let item = await readRecord(record.resource, record.resourceId);
  if (item?.taskId) item = await readRecord("tasks", item.taskId);
  if (item?.projectId) item = await readRecord("projects", item.projectId);
  return item?.organizationId;
}

export function ActivityOrganization({ record }: { record: ResourceRecord }) {
  const [resolved, setResolved] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    setResolved(null);
    if (typeof fetch === "undefined") return;
    let active = true;
    void (async () => {
    const id = await organizationId(record);
    if (!id || !active) return;
    const cached = names.get(id);
    let request = cached && cached.expires > Date.now() ? cached.request : undefined;
    if (!request) {
      request = fetch(`/api/v1/organizations/${encodeURIComponent(id)}`)
        .then(async response => {
          if (!response.ok) return null;
          const body = await response.json() as { data?: { name?: string } };
          return typeof body.data?.name === "string" ? body.data.name : null;
        }).catch(() => null);
      names.set(id, { expires: Date.now() + 15000, request });
    }
    const name = await request;
      if (!name) names.delete(id);
      if (active && name) setResolved({ id, name });
    })();
    return () => { active = false; };
  }, [record]);
  const name = record.organizationName || resolved?.name;
  return name ? <span className="activity-organization">{name}</span> : null;
}
