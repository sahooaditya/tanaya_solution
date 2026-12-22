// Compare a generated task report with current WorkSphere PostgreSQL records.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";

const require = createRequire(new URL("../backend/package.json", import.meta.url));
require("./load-env.cjs");
const { Pool } = require("pg");
const directory = process.argv[2];
if (!directory || !process.env.DATABASE_URL) {
  console.error("Provide a report directory and configure the backend database.");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const report = JSON.parse(await readFile(path.join(directory, "report.json"), "utf8"));
  const text = await readFile(path.join(directory, "tasks.jsonl"), "utf8");
  const tasks = text.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  const organizations = await pool.query("SELECT id::text, name FROM organizations");
  const projects = await pool.query("SELECT id::text, name, organization_id::text FROM projects");
  const databaseTasks = await pool.query(
    "SELECT id::text, project_id::text, title, status FROM tasks");
  const organizationNames = new Map(organizations.rows.map((o) => [o.id, o.name]));
  const projectInfo = new Map(projects.rows.map((p) => [p.id, p]));
  let catalogMatches = null;
  try {
    const catalog = JSON.parse(await readFile(path.join(directory, "organizations.json"), "utf8"));
    const listed = catalog.organizations;
    const listedProjects = listed.flatMap((o) => o.projects.map((p) => ({ ...p, organization_id: o.organization_id })));
    catalogMatches = listed.length === organizations.rows.length &&
      new Set(listed.map((o) => o.organization_id)).size === listed.length &&
      listed.every((o) => organizationNames.get(o.organization_id) === o.organization_name) &&
      listedProjects.length === projects.rows.length &&
      new Set(listedProjects.map((p) => p.project_id)).size === listedProjects.length &&
      listedProjects.every((p) => projectInfo.get(p.project_id)?.name === p.project_name &&
        projectInfo.get(p.project_id)?.organization_id === p.organization_id);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const byId = new Map(databaseTasks.rows.map((t) => [t.id, t]));
  const matching = tasks.filter((task) => {
    const row = byId.get(task.task_id);
    const project = row && projectInfo.get(row.project_id);
    return row && row.project_id === task.project_id && row.title === task.task_title &&
      row.status === task.status && project?.name === task.project_name &&
      project?.organization_id === task.organization_id &&
      organizationNames.get(project?.organization_id) === task.organization_name;
  }).length;
  const uniqueTasks = new Set(tasks.map((t) => t.task_id)).size;
  const completed = databaseTasks.rows.filter((t) => t.status === "done").length;
  const passed = catalogMatches !== false && matching === tasks.length && uniqueTasks === tasks.length &&
    tasks.length === databaseTasks.rows.length &&
    report.summary.total_tasks === databaseTasks.rows.length &&
    report.summary.completed === completed;
  console.log(JSON.stringify({
    result: passed ? "PASS" : "MISMATCH",
    checked_at: new Date().toISOString(),
    database_projects: projects.rows.length,
    database_organizations: organizations.rows.length,
    organization_catalog_matches: catalogMatches,
    database_tasks: databaseTasks.rows.length,
    report_tasks: tasks.length,
    matching_task_names_projects_statuses: matching,
    database_completed: completed,
    report_completed: report.summary.completed,
  }, null, 2));
  if (!passed) process.exitCode = 1;
} catch {
  console.error("Live verification failed. Check the database connection and report files.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
