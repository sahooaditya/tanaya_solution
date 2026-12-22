# Assessment 06 – FastAPI analytics service

The service reads current organizations, projects and tasks from the WorkSphere API and calculates project completion, open tasks, overdue tasks and workload by status. Empty projects and organizations remain visible.

## Run on Windows

Start the WorkSphere backend on port 4000. From the repository root, run

```powershell
Set-Location analytics
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[test]"
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn worksphere_analytics.main:app --host 127.0.0.1 --port 8000 --reload
```

If `py` is unavailable, use an installed Python 3.11+ executable in its place. This workspace already has an environment at `analytics/.venv`, so you can run the final two commands directly from the analytics folder.

Set `WORKSPHERE_API_URL` in the analytics terminal if the backend uses another address. The default is `http://localhost:4000`.

## Endpoints

| Method | Path | Result |
| --- | --- | --- |
| GET | /health | Service status |
| GET | /api/v1/analytics/overview | Task totals and overdue count |
| GET | /api/v1/analytics/projects | Project metrics |
| GET | /api/v1/analytics/workload | Task counts by project and status |
| GET | /api/v1/analytics/dashboard | Combined report, tasks, catalog and workload |

Analytics endpoints accept optional `organization_id` and `as_of` (YYYY-MM-DD) query parameters. The date determines whether an open task is overdue. Metrics use current task states, so the date does not reconstruct historical states. Workload is grouped by project because task records do not currently include assignees. Overdue counts require a due date in the source task.

Interactive API documentation is at http://localhost:8000/docs.

## Frontend

Open http://localhost:3000/processing-reports with the backend and analytics service running. The page shows **FastAPI live analytics** and a Project workload table. If FastAPI is unavailable, it falls back to the existing workspace API and then saved reports.

Set `WORKSPHERE_ANALYTICS_URL` in the frontend `.env.local` to change the service URL. Restart the frontend after changing it.

## Tests

The test suite covers metrics, empty projects, organization filtering, API responses, invalid source references and pagination. Source data is fetched for each analytics request.
