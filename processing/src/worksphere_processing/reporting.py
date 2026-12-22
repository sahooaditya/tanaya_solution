import csv
import json
import sqlite3
from dataclasses import asdict
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from .validation import InputError, parse_event

FIELDS = ("project_id", "project_name", "organization_id", "organization_name", "total_tasks", "completed", "open_tasks", "overdue",
          "completion_rate", "activity_events")


def generate_report(source: Path, output: Path, as_of: date, skip_invalid: bool = False) -> dict:
    """Stream CSV into a disk-backed index and write project reports incrementally."""
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output) as work:
        root = Path(work)
        db = sqlite3.connect(root / "index.sqlite")
        try:
            db.executescript("""
                CREATE TABLE events (id TEXT PRIMARY KEY, payload TEXT NOT NULL,
                    project TEXT NOT NULL, occurred TEXT NOT NULL);
                CREATE TABLE tasks (id TEXT PRIMARY KEY, project TEXT NOT NULL,
                    status TEXT NOT NULL, due TEXT, occurred TEXT NOT NULL, event TEXT NOT NULL, title TEXT);
                CREATE TABLE project_names (id TEXT PRIMARY KEY, name TEXT NOT NULL,
                    occurred TEXT NOT NULL, event TEXT NOT NULL);
                CREATE TABLE project_organizations (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL,
                    organization_name TEXT, occurred TEXT NOT NULL, event TEXT NOT NULL);
            """)
            invalid = duplicates = future = 0
            with source.open(encoding="utf-8-sig", newline="") as stream:
                reader = csv.DictReader(stream, strict=True)
                required = {"event_id", "task_id", "project_id", "status", "occurred_at"}
                if not reader.fieldnames or not required.issubset(reader.fieldnames):
                    raise InputError("CSV is missing required headers.")
                if len(reader.fieldnames) != len(set(reader.fieldnames)):
                    raise InputError("CSV contains duplicate headers.")
                try:
                    for row in reader:
                        try:
                            event = parse_event(row)
                            payload = json.dumps(asdict(event), sort_keys=True)
                            existing = db.execute("SELECT payload FROM events WHERE id=?", (event.event_id,)).fetchone()
                            if existing:
                                if existing[0] != payload:
                                    raise InputError("Conflicting duplicate event_id.")
                                duplicates += 1
                                continue
                            task = db.execute("SELECT project FROM tasks WHERE id=?", (event.task_id,)).fetchone()
                            if task and task[0] != event.project_id:
                                raise InputError("Task belongs to multiple projects.")
                            db.execute("INSERT INTO events VALUES (?,?,?,?)",
                                       (event.event_id, payload, event.project_id, event.occurred_at))
                            if event.occurred_at[:10] > as_of.isoformat():
                                future += 1
                                continue
                            if event.project_name:
                                db.execute("""
                                    INSERT INTO project_names VALUES (?,?,?,?)
                                    ON CONFLICT(id) DO UPDATE SET name=excluded.name,
                                        occurred=excluded.occurred, event=excluded.event
                                    WHERE (excluded.occurred, excluded.event) > (project_names.occurred, project_names.event)
                                """, (event.project_id, event.project_name, event.occurred_at, event.event_id))
                            if event.organization_id:
                                db.execute("""
                                    INSERT INTO project_organizations VALUES (?,?,?,?,?)
                                    ON CONFLICT(id) DO UPDATE SET organization_id=excluded.organization_id,
                                        organization_name=excluded.organization_name,
                                        occurred=excluded.occurred, event=excluded.event
                                    WHERE (excluded.occurred, excluded.event) > (project_organizations.occurred, project_organizations.event)
                                """, (event.project_id, event.organization_id, event.organization_name,
                                      event.occurred_at, event.event_id))
                            db.execute("""
                                INSERT INTO tasks VALUES (?,?,?,?,?,?,?)
                                ON CONFLICT(id) DO UPDATE SET status=excluded.status, due=excluded.due,
                                    occurred=excluded.occurred, event=excluded.event,
                                    title=coalesce(excluded.title,tasks.title)
                                WHERE (excluded.occurred, excluded.event) > (tasks.occurred, tasks.event)
                            """, (event.task_id, event.project_id, event.status, event.due_date,
                                  event.occurred_at, event.event_id, event.task_title))
                        except InputError as exc:
                            if not skip_invalid:
                                raise InputError(f"CSV line {reader.line_num}: {exc}") from exc
                            invalid += 1
                except csv.Error as exc:
                    raise InputError(f"Malformed CSV near line {reader.line_num}.") from exc
            db.commit()
            query = """
                SELECT t.project, (SELECT name FROM project_names p WHERE p.id=t.project),
                    (SELECT organization_id FROM project_organizations o WHERE o.id=t.project),
                    (SELECT organization_name FROM project_organizations o WHERE o.id=t.project),
                    count(*), sum(t.status='done'),
                    sum(t.status!='done' AND t.due IS NOT NULL AND t.due < ?),
                    (SELECT count(*) FROM events e WHERE e.project=t.project AND substr(e.occurred,1,10)<=?)
                FROM tasks t GROUP BY t.project ORDER BY t.project
            """
            db.execute("CREATE INDEX events_project_time ON events(project, occurred)")
            totals = {"total_tasks": 0, "completed": 0, "open_tasks": 0, "overdue": 0, "activity_events": 0}
            project_count = 0
            with (root / "report.csv").open("w", encoding="utf-8", newline="") as csv_out, \
                 (root / "report.json").open("w", encoding="utf-8") as json_out:
                writer = csv.DictWriter(csv_out, fieldnames=FIELDS)
                writer.writeheader()
                json_out.write('{"projects":[')
                for project, name, org_id, org_name, count, done, overdue, events in db.execute(query, (as_of.isoformat(), as_of.isoformat())):
                    item = dict(zip(FIELDS, (project, name, org_id, org_name, count, done, count-done, overdue, round(done/count, 4), events)))
                    writer.writerow(item)
                    if project_count:
                        json_out.write(",")
                    json_out.write(json.dumps(item, ensure_ascii=False))
                    project_count += 1
                    for key in totals:
                        totals[key] += item[key]
                metadata = {"as_of": as_of.isoformat(), "projects": project_count, "invalid_rows": invalid,
                            "duplicate_events": duplicates, "future_events": future, **totals}
                json_out.write('],"summary":' + json.dumps(metadata) + "}")
            with (root / "tasks.jsonl").open("w", encoding="utf-8") as task_out:
                for task_id, title, project_id, name, org_id, org_name, status, due in db.execute("""
                    SELECT t.id,t.title,t.project,p.name,o.organization_id,o.organization_name,t.status,t.due
                    FROM tasks t LEFT JOIN project_names p ON p.id=t.project
                    LEFT JOIN project_organizations o ON o.id=t.project
                    ORDER BY t.project,t.id
                """):
                    task_out.write(json.dumps({"task_id": task_id, "task_title": title,
                        "project_id": project_id, "project_name": name, "organization_id": org_id,
                        "organization_name": org_name, "status": status,
                        "due_date": due}, ensure_ascii=False) + "\n")
            (root / "report.csv").replace(output / "report.csv")
            (root / "report.json").replace(output / "report.json")
            (root / "tasks.jsonl").replace(output / "tasks.jsonl")
            return metadata
        finally:
            db.close()
