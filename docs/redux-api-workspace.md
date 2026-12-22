# Redux Toolkit API workspace

The frontend uses Redux Toolkit Query for the existing versioned business API.
The API slice lives in `src/lib/store/workspace-api.ts` and the store is created
per provider instance in `src/lib/store/store.ts`. The root layout supplies it
to client components.

## Run locally

1. Install dependencies with `npm install` in the repository root and in `backend`.
2. In `backend`, run `npm run dev` (default port 4000).
3. In the repository root, run `npm run dev`.
4. Open http://localhost:3000/api-workspace or select API workspace from a demo dashboard.

For a different backend address, set `WORKSPHERE_API_URL` before starting Next.js,
for example `http://localhost:4100`. The Next.js rewrite forwards
`/api/v1/*` to that server. Restart Next.js after changing the value.

## Usage

Create an organization first, then use its ID to create projects or teams.
Use a project ID for milestones and tasks, and a task ID for comments.
The resource tabs support search, pagination, detail views, and create/edit/delete
where the backend supports them. Activity is read-only. Invitations are stored
records in the current API; email delivery is not implemented here.

RTK Query caches lists and individual records, refetches subscribed queries
after successful mutations, and exposes loading and error states. The API
workspace uses live requests. The role dashboards remain separate demo data.
The current Express routes use an in-memory repository, so records disappear
when the backend restarts. No login endpoints are connected.

## Checks

Run `npm run typecheck` and `npm test` in the repository root.

## Dashboard integration

The workspace dashboard now reads organization, project, task and activity data
through RTK Query. Task checkboxes update the backend. Resource management links
open the corresponding API workspace tab for all eight resources. Dashboard
views share the same connected data; the selected role changes the heading and
navigation preview only. No role-based data filtering or login integration is
provided by this frontend. Dashboard tables show up to 100 projects and tasks,
and the first 20 activity records. Use the resource tabs for full pagination.

