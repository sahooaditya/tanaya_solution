# Assessment 07 - Real-time updates and job queues

## Implementation

The Express API publishes workspace changes after recording activity. Server-Sent Events (SSE) deliver the change to the frontend. The Redux store refreshes the affected resource and activity lists. On reconnection it refreshes all lists.

The background queue runs project-summary calculations in FIFO order. A job moves through queued, running, completed or failed. The frontend polls the job status and displays the result.

## Run

Start the backend and frontend in separate terminals from the repository root.

```powershell
cd backend
npm run dev
```

```powershell
npm run dev
```

Open http://localhost:3000/background-jobs and select **Generate summary**. Open API workspace in another tab and change a task. The activity list refreshes when the backend publishes the change.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/v1/events | SSE workspace-change stream |
| POST | /api/v1/jobs/project-summary | Queue a project summary |
| GET | /api/v1/jobs/:id | Read status and result |

```powershell
$job = Invoke-RestMethod -Method Post http://localhost:4000/api/v1/jobs/project-summary
Invoke-RestMethod "http://localhost:4000/api/v1/jobs/$($job.data.id)"
```

## Verify

From the repository root

```powershell
npm --prefix backend test
npm --prefix backend run typecheck
npm run typecheck
npm test
```

## Scope

With PostgreSQL configured, jobs and results are stored in `background_jobs`. Workers claim jobs using a lease and retry failed or interrupted work up to three attempts. Expired leases are recovered on startup or during polling. The queue used by isolated in-memory tests remains temporary.

Apply migration 006 from the backend folder before starting the API.

```powershell
npm run db:migrate
npm run test:persistence
npm run dev
```

Inspect `public.background_jobs` in pgAdmin. Completed jobs remain available through the job status endpoint after a restart.

Event subscriptions remain local to each backend process. Changes made directly in PostgreSQL do not emit events. Reconnecting clients refresh their lists.
