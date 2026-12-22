"use client";

import { useState, type FormEvent } from "react";
import { Building2, CalendarDays, CheckSquare2, FolderKanban, MessageSquare, Radio, Target, Users, Mail } from "lucide-react";
import { PageIntro } from "@/components/visual/PageIntro";
import { ActivityTimeline } from "./ActivityTimeline";
import {
  resources, type Resource, type WritableResource, type ResourceRecord, type ResourceInput,
  useListQuery, useGetQuery, useCreateMutation, useUpdateMutation, useRemoveMutation, useSendInvitationMutation,
} from "@/lib/store/workspace-api";

const fields: Record<WritableResource, { key: string; label: string; options?: string[]; optional?: boolean }[]> = {
  organizations: [{ key: "name", label: "Organization name" }],
  invitations: [{ key: "organizationId", label: "Organization ID" }, { key: "email", label: "Email address" }],
  teams: [{ key: "organizationId", label: "Organization ID" }, { key: "name", label: "Team name" }],
  projects: [{ key: "organizationId", label: "Organization ID" }, { key: "name", label: "Project name" }],
  milestones: [{ key: "projectId", label: "Project ID" }, { key: "name", label: "Milestone name" }, { key: "dueDate", label: "Due date", optional: true }],
  tasks: [{ key: "projectId", label: "Project ID" }, { key: "title", label: "Task title" }, { key: "status", label: "Status", options: ["todo", "in_progress", "done"] }],
  comments: [{ key: "taskId", label: "Task ID" }, { key: "body", label: "Comment" }],
};
const resourceIcons = { organizations: Building2, invitations: Mail, teams: Users, projects: FolderKanban,
  milestones: Target, tasks: CheckSquare2, comments: MessageSquare, activity: Radio };

function errorText(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data;
    if (data && typeof data === "object" && "error" in data) {
      if (typeof data.error === "string") return data.error;
      if (data.error && typeof data.error === "object" && "message" in data.error && typeof data.error.message === "string") {
        const fields = "fields" in data.error && data.error.fields && typeof data.error.fields === "object"
          ? Object.keys(data.error.fields).join(", ") : "";
        return fields ? `${data.error.message} Check: ${fields}.` : data.error.message;
      }
    }
  }
  return "The API request failed. Check the backend connection and submitted values.";
}

function ReferenceField({ field, value, onChange }: {
  field: "organizationId" | "projectId" | "taskId"; value: string; onChange: (value: string) => void;
}) {
  const resource = field === "organizationId" ? "organizations" : field === "projectId" ? "projects" : "tasks";
  const { data, isLoading, isError, refetch } = useListQuery({ resource, limit: 100 });
  const records = data?.data ?? [];
  return <>
    <select required value={value} onChange={(e) => onChange(e.target.value)} disabled={isLoading || isError}>
      <option value="">{isLoading ? "Loading…" : `Select from ${resource}`}</option>
      {value && !records.some((record) => record.id === value) && <option value={value}>{value}</option>}
      {records.map((record) => <option key={record.id} value={record.id}>{record.name || record.title || record.id}</option>)}
    </select>
    {isError && <button type="button" onClick={() => refetch()}>Retry loading {resource}</button>}
    {!isLoading && !isError && !records.length && <small>Create a record in {resource} first.</small>}
    {(data?.meta.total ?? 0) > 100 && <small>Showing the first 100 {resource}.</small>}
  </>;
}

function RecordDetails({ resource, id, close }: { resource: Resource; id: string; close: () => void }) {
  const { data, isLoading, error } = useGetQuery({ resource, id });
  return <section className="api-form" aria-label="Record details">
    <h3>Record details</h3>
    {isLoading ? <p role="status">Loading details…</p> : error ? <p role="alert">{errorText(error)}</p> :
      Object.entries(data?.data ?? {}).map(([key, value]) => <div key={key}><strong>{key}</strong> · {value}</div>)}
    <button onClick={close}>Close details</button>
  </section>;
}

function ResourcePanel({ resource }: { resource: Resource }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ResourceRecord | null>(null);
  const [form, setForm] = useState<ResourceInput | null>(null);
  const [message, setMessage] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useListQuery({ resource, page, limit: 20, search: search || undefined });
  const [create, creating] = useCreateMutation();
  const [update, updating] = useUpdateMutation();
  const [remove, removing] = useRemoveMutation();
  const [sendInvitation, sending] = useSendInvitationMutation();
  const writable = resource !== "activity";
  const definitions = writable ? fields[resource] : [];
  const busy = creating.isLoading || updating.isLoading || removing.isLoading || sending.isLoading;

  async function sendEmail(id: string) {
    try {
      await sendInvitation(id).unwrap();
      setMessage("Invitation email accepted by the provider.");
    } catch (err) { setMessage(errorText(err)); }
  }

  function openForm(record: ResourceRecord | null) {
    setEditing(record);
    setForm(Object.fromEntries(definitions.map(({ key, options }) => [key, record?.[key] ?? options?.[0] ?? ""])));
    setMessage("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || resource === "activity") return;
    const body = Object.fromEntries(Object.entries(form).filter(([, value]) => value.trim() !== ""));
    try {
      if (editing) await update({ resource, id: editing.id, body }).unwrap();
      else await create({ resource, body }).unwrap();
      setMessage(editing ? "Record updated." : "Record created.");
      setForm(null);
      setEditing(null);
    } catch (err) { setMessage(errorText(err)); }
  }
  async function confirmDelete() {
    if (!deleteId || resource === "activity") return;
    try {
      await remove({ resource, id: deleteId }).unwrap();
      setMessage("Record deleted.");
      setDeleteId(null);
      setPage(1);
    } catch (err) { setMessage(errorText(err)); setDeleteId(null); }
  }
  return (
    <section className={`api-panel ${resource === "activity" ? "activity-panel" : ""}`}>
      <div className="api-toolbar">
        <div>
          <h2>{resource === "activity" ? "Activity feed" : resource.charAt(0).toUpperCase() + resource.slice(1)}</h2>
          {resource === "activity" && <p className="activity-subtitle">Recent changes across your workspace.</p>}
        </div>
        <div className="api-actions">
          <input aria-label={resource === "activity" ? "Search activity" : "Search records"}
            placeholder={resource === "activity" ? "Search activity" : "Search records"} value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          {writable && <button className="primary-button" onClick={() => openForm(null)}>Add record</button>}
        </div>
      </div>
      {message && <p role="status" className="api-message">{message}</p>}
      {detailId && <RecordDetails resource={resource} id={detailId} close={() => setDetailId(null)} />}
      {form && <form className="api-form" onSubmit={submit}>
        <h3>{editing ? "Edit record" : "New record"}</h3>
        {definitions.map(({ key, label, options, optional }) => <label className="field" key={key}>{label}
          {key === "organizationId" || key === "projectId" || key === "taskId" ?
            <ReferenceField field={key} value={form[key] ?? ""} onChange={(value) => setForm({ ...form, [key]: value })}/> :
          options ? <select value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
            {options.map((option) => <option key={option}>{option}</option>)}
          </select> : <input required={!optional} type={key === "email" ? "email" : key === "dueDate" ? "date" : "text"}
            value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })}/>}
        </label>)}
        <div className="api-actions"><button className="primary-button" disabled={busy}>Save</button>
          <button type="button" onClick={() => setForm(null)}>Cancel</button></div>
      </form>}
      {deleteId && <div className="api-form"><p>Delete this record?</p><div className="api-actions">
        <button disabled={busy} onClick={confirmDelete}>Confirm delete</button><button onClick={() => setDeleteId(null)}>Cancel</button>
      </div></div>}
      {isLoading ? <p role="status">Loading records…</p> : error ? <div role="alert">
        <p>{errorText(error)}</p><button onClick={() => refetch()}>Retry</button>
      </div> : !data?.data.length ? <p>No records found.</p> : resource === "activity" ?
        <ActivityTimeline key={page + ":" + search} records={data.data}/> : <div className="api-records">
        {data.data.map((record) => <article className="api-record" key={record.id}>
          <div><strong>{record.name || record.title || record.message || record.email || record.body || record.id}</strong>
            <div className="api-record-meta">{Object.entries(record).filter(([key]) => key !== "id").map(([key, value]) =>
              <span key={key}>{key}: {value}</span>)}</div>
            <small>ID: {record.id}</small>
          </div>
          <div className="api-actions"><button onClick={() => setDetailId(record.id)}>View</button>
            {resource === "invitations" && (record.deliveryStatus === "pending" || record.deliveryStatus === "failed") &&
              <button disabled={busy} onClick={() => sendEmail(record.id)}>Send email</button>}
            {writable && <><button onClick={() => openForm(record)}>Edit</button>
            <button onClick={() => setDeleteId(record.id)}>Delete</button></>}</div>
        </article>)}
      </div>}
      <div className="api-actions api-pagination">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}{isFetching ? " · Loading…" : ""}</span>
        <button disabled={!data || page * 20 >= data.meta.total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  );
}

export function ApiWorkspace({ initialResource = "organizations" }: { initialResource?: Resource }) {
  const [resource, setResource] = useState<Resource>(initialResource);
  return <section className="api-workspace">
    <PageIntro eyebrow="Workspace data" title="API workspace"
      description="Browse and manage your connected organizations, projects and tasks."/>
    <nav className="api-tabs" aria-label="API resources">{resources.map((item) =>
      { const Icon = resourceIcons[item]; return <button key={item} aria-pressed={item === resource} onClick={() => setResource(item)}><Icon size={16}/>{item}</button>; })}</nav>
    <ResourcePanel key={resource} resource={resource}/>
  </section>;
}

