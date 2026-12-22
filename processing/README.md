# Assessment 05 – Advanced Python Processing

This package generates task productivity reports and prepares a local knowledge index from JSONL documents. It can export a current task snapshot from the existing WorkSphere API.

## Setup on Windows

From the repository root in PowerShell, with Python 3.11 or newer installed

```powershell
Set-Location processing
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[test]"
.\.venv\Scripts\python.exe -m pytest -v
```

## Generate reports

```powershell
.\.venv\Scripts\worksphere-process.exe report --input samples/task_activity_v1.csv --output reports --as-of 2026-01-06
```

The output contains `report.csv` and `report.json` with per-project task totals, completed and open tasks, overdue tasks, completion rate and activity counts. It also writes `tasks.jsonl` with task titles, project names, statuses and due dates. Existing files with these names are replaced. Example results are in `samples/report`.

Optional CSV column `task_title` supplies the task name in the frontend task breakdown. API snapshots include it automatically.

Optional `organization_id` and `organization_name` columns group projects by organization in the frontend. API snapshots populate both from the organization and project catalogs. To also display organizations and projects without task activity, pass `--catalog reports/organizations.json` to the snapshot command and generate the report into `reports`.

The frontend displays reports at `/processing-reports`. It prefers `processing/reports/live-verified` when present, then `processing/reports`, then the labeled sample report. Generate a new verified snapshot into a separate folder and replace the verified files when ready to refresh that view. The snapshot does not update automatically.

The CSV requires `event_id,task_id,project_id,status,occurred_at`. Optional `project_name` supplies the display name and `due_date` uses YYYY-MM-DD. Status is `todo`, `in_progress` or `done`. Timestamps must include a timezone. The latest event per task through the end of the UTC as-of date determines its state. An open task is overdue when its due date is earlier than the as-of date. Equal timestamps are ordered by event ID. Repeated identical events are counted once. Conflicting event IDs and invalid rows stop processing by default. Add `--skip-invalid` to count and skip invalid rows. Malformed CSV structure still stops processing.

Input is streamed into a temporary disk-backed SQLite index. Ensure the output drive has space for the index and reports. The temporary index is removed after processing.

## Export from the existing API

Start the WorkSphere backend separately, then run

```powershell
$capturedAt = (Get-Date).ToUniversalTime().ToString("o")
.\.venv\Scripts\worksphere-process.exe snapshot --base-url http://localhost:4000/api/v1 --output samples/live_tasks.csv --captured-at $capturedAt
.\.venv\Scripts\worksphere-process.exe report --input samples/live_tasks.csv --output reports/live
```

This exports current task states as one event per task and includes project names from the project catalog. It does not reconstruct historical activity. Due dates are included when the API supplies `dueDate` in YYYY-MM-DD format. Use a real activity export for historical productivity measurements.

## Prepare knowledge documents

```powershell
.\.venv\Scripts\worksphere-process.exe knowledge --input samples/knowledge_v1.jsonl --checkpoint reports/knowledge.sqlite
```

Each JSONL line contains `organization_id`, `document_id`, `source_ref`, `updated_at` and `text`. The sample files contain synthetic data created for this assessment. Source references identify the originating record. Text is whitespace-normalized, split into overlapping chunks and processed into deterministic, normalized token-hash features. These local features are a baseline for experimentation. They do not call a hosted AI model.

The SQLite checkpoint records document fingerprints, versions, status and chunks. Repeating the command skips unchanged documents. Older updates are ignored. Changed chunk settings or feature versions trigger reprocessing. Failed documents can be retried by rerunning the command. A provider can signal throttling for up to three attempts per chunk. Invalid and failed documents produce a nonzero exit code. Only consume chunks belonging to documents marked `ready`, and filter by organization when reading them.

## Workspace knowledge search

Open [Knowledge search](http://localhost:3000/knowledge-search) with the backend and frontend running. Select an organization and search for a project or task. Results include the source reference and a similarity score.

The page builds a temporary index from the current project and task API records for each search. The local Python pipeline normalizes text, chunks it, generates token-hash features and ranks matching chunks. The temporary index is removed after the request. No hosted model or prompt is used. Scores measure token-feature similarity and can include accidental hash matches.

For a reusable, resumable index, run from the repository root after installing the package in the Python environment

```powershell
.\tmp\processing-venv\Scripts\python.exe -m worksphere_processing.cli workspace-index --checkpoint processing/reports/workspace-knowledge.sqlite
.\tmp\processing-venv\Scripts\python.exe -m worksphere_processing.cli knowledge-search --checkpoint processing/reports/workspace-knowledge.sqlite --organization YOUR_ORGANIZATION_ID --query "homepage"
```

Use a dedicated checkpoint for `workspace-index`. A successful sync removes records no longer present in the API catalog. Failed entries can be retried on the next run. Search returns only ready entries. Source references point to the originating project or task. The synthetic JSONL sample and live API records have separate provenance.

Set `WORKSPHERE_AI_ENABLED=false` in the frontend environment to disable the search page. The main application continues to work. Set `WORKSPHERE_PYTHON` to the Python executable if the default local environment is unavailable.

The current search is a local feature-based baseline. It does not generate answers. Authentication and authorization acceptance has not been verified as part of this extension.

## Verification

The live check compares a freshly generated API snapshot report with PostgreSQL task IDs, titles, project names and statuses. It also compares task and completion totals. It reads the backend's existing environment configuration and prints aggregate results only.

After generating a fresh report with the snapshot commands above, run from the repository root

```powershell
node processing/verify-live.mjs processing/reports
```

The comparison assumes records remain unchanged between export and verification. The captured aggregate result is in `live-verification.json`.

```powershell
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe benchmark.py --rows 10000
```

Tests cover validation, duplicate events, date boundaries, report output, checkpoint reuse, stale updates, retries, recovery and API pagination using a simulated response. The benchmark generates synthetic events and verifies totals. Runtime depends on the machine.
