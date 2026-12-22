import { execFile } from "node:child_process";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { fetchLiveReport } from "../processing-reports/live-data";
import { PageIntro } from "@/components/visual/PageIntro";
import { SearchForm } from "./SearchForm";
import { KnowledgeResultCard } from "./KnowledgeResultCard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const run = promisify(execFile);

async function pythonPath() {
  if (process.env.WORKSPHERE_PYTHON) return process.env.WORKSPHERE_PYTHON;
  for (const candidate of [
    path.join(process.cwd(), "processing", ".venv", "Scripts", "python.exe"),
    path.join(process.cwd(), "processing", ".venv", "bin", "python"),
    path.join(process.cwd(), "tmp", "processing-venv", "Scripts", "python.exe"),
  ]) {
    try { await access(candidate); return candidate; } catch { /* Try the next local runtime. */ }
  }
  return "python";
}

type SearchResult = { document_id: string; source_ref: string; text: string; score: number };

async function searchWorkspace(organization: string, query: string): Promise<SearchResult[]> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "worksphere-knowledge-"));
  try {
    const python = await pythonPath();
    const checkpoint = path.join(directory, "workspace.sqlite");
    const base = (process.env.WORKSPHERE_API_URL || "http://localhost:4000").replace(/\/$/, "");
    const api = base.endsWith("/api/v1") ? base : `${base}/api/v1`;
    const options = { cwd: process.cwd(), timeout: 30000, maxBuffer: 1024 * 1024 };
    await run(python, ["-m", "worksphere_processing.cli", "workspace-index", "--base-url", api,
      "--checkpoint", checkpoint], options);
    const result = await run(python, ["-m", "worksphere_processing.cli", "knowledge-search",
      "--checkpoint", checkpoint, "--organization", organization, `--query=${query}`], options);
    return JSON.parse(result.stdout).results;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export default async function KnowledgeSearch({ searchParams }: {
  searchParams: { organization?: string; query?: string };
}) {
  const enabled = process.env.WORKSPHERE_AI_ENABLED !== "false";
  const live = enabled ? await fetchLiveReport() : null;
  const organizations = live?.catalog.organizations ?? [];
  const projects = live?.report.projects.map((project) => ({
    id: project.project_id, organizationId: project.organization_id || "", label: project.project_name,
  })) ?? [];
  const projectOrganizations = new Map(projects.map((project) => [project.id, project.organizationId]));
  const tasks = live?.tasks.map((task) => ({
    id: task.task_id, organizationId: projectOrganizations.get(task.project_id) || "", label: task.task_title,
  })) ?? [];
  const projectDetails = new Map(live?.report.projects.map((project) => [project.project_id, project]) ?? []);
  const taskDetails = new Map(live?.tasks.map((task) => [task.task_id, task]) ?? []);
  const organization = searchParams.organization || organizations[0]?.organization_id || "";
  const query = (searchParams.query || "").trim().slice(0, 500);
  let results: SearchResult[] | null = null;
  let failed = false;
  if (enabled && live && organization && query) {
    try { results = await searchWorkspace(organization, query); } catch { failed = true; }
  }
  return <WorkspaceShell role="manager">
    <section className="processing-reports">
      <PageIntro eyebrow="Workspace intelligence" title="Knowledge search"
        description="Find relevant projects and tasks with local knowledge search."/>
      {!enabled ? <p>Knowledge search is disabled.</p> : !live ? <p>Workspace data is unavailable. Try refreshing.</p> : (
        <>
          <SearchForm key={`${organization}:${query}`} organizations={organizations} projects={projects}
            tasks={tasks} initialOrganization={organization} initialQuery={query}/>
          {failed && <p role="status">Search could not be completed. Check the Python setup and try again.</p>}
          {results && <section className="knowledge-results" aria-label="Search results">
            <div className="knowledge-results-heading">
              <div><span className="knowledge-overline">SEARCH RESULTS</span><h2>Matching records</h2></div>
              <span className="knowledge-count">{results.length} {results.length === 1 ? "result" : "results"}</span>
            </div>
            {results.length ? <div className="knowledge-grid">{results.map((result) => {
              const [resource, id] = result.source_ref.split("/");
              const task = resource === "tasks" ? taskDetails.get(id) : undefined;
              const project = projectDetails.get(task?.project_id || id);
              const kind = resource === "tasks" ? "task" : "project";
              const title = task?.task_title || project?.project_name || (kind === "task" ? "Task" : "Project");
              const context = kind === "task" && project
                ? `${project.project_name} · ${task?.status.replaceAll("_", " ") || ""}`
                : project?.organization_name || undefined;
              return <KnowledgeResultCard key={result.document_id} kind={kind} title={title}
                context={context} text={result.text} source={result.source_ref} score={result.score}/>;
            })}</div> : <p className="knowledge-empty">No matching project or task records.</p>}
          </section>}
          <p className="knowledge-note">Results use local token features. Similarity is a ranking score, not a confidence estimate.</p>
        </>
      )}
    </section>
  </WorkspaceShell>;
}
