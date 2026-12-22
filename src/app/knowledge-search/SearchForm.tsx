"use client";

import { useState } from "react";

type SearchOrganization = { organization_id: string; organization_name: string };
type SearchOption = { id: string; organizationId: string; label: string };

export function SearchForm({ organizations, projects, tasks, initialOrganization, initialQuery }: {
  organizations: SearchOrganization[];
  projects: SearchOption[];
  tasks: SearchOption[];
  initialOrganization: string;
  initialQuery: string;
}) {
  const [organization, setOrganization] = useState(initialOrganization);
  const [query, setQuery] = useState(initialQuery);
  const visibleProjects = projects.filter((item) => item.organizationId === organization);
  const visibleTasks = tasks.filter((item) => item.organizationId === organization);
  const hasQuery = [...visibleProjects, ...visibleTasks].some((item) => item.label === query);
  return <form className="api-form" method="get" action="/knowledge-search">
    <label>Organization
      <select name="organization" value={organization} onChange={(event) => {
        setOrganization(event.target.value);
        setQuery("");
      }}>
        {organizations.map((org) => <option key={org.organization_id} value={org.organization_id}>{org.organization_name}</option>)}
      </select>
    </label>
    <label>Search
      <select name="query" value={query} onChange={(event) => setQuery(event.target.value)} required>
        <option value="">Select a project or task</option>
        {query && !hasQuery && <option value={query}>{query}</option>}
        {visibleProjects.length > 0 && <optgroup label="Projects">
          {visibleProjects.map((item) => <option key={item.id} value={item.label}>{item.label}</option>)}
        </optgroup>}
        {visibleTasks.length > 0 && <optgroup label="Tasks">
          {visibleTasks.map((item) => <option key={item.id} value={item.label}>{item.label}</option>)}
        </optgroup>}
      </select>
    </label>
    {!visibleProjects.length && !visibleTasks.length && <small>No projects or tasks in this organization.</small>}
    <button className="primary-button" type="submit" disabled={!organization || !query}>Search knowledge</button>
  </form>;
}
