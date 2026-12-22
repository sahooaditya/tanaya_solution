"""Export current WorkSphere task snapshots through the existing business API."""
import csv
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from .validation import InputError, required_text, utc_timestamp


def fetch_page(url: str) -> dict:
    with urlopen(url, timeout=15) as response:
        return json.load(response)


def records(base_url: str, resource: str, fetch):
    page = 1
    count = 0
    while True:
        result = fetch(f"{base_url.rstrip('/')}/{resource}?page={page}&limit=100")
        if not isinstance(result, dict) or not isinstance(result.get("data"), list):
            raise InputError("Unexpected API response.")
        meta = result.get("meta")
        total = meta.get("total") if isinstance(meta, dict) else None
        if not isinstance(total, int) or total < 0:
            raise InputError("Unexpected API pagination.")
        for record in result["data"]:
            if not isinstance(record, dict):
                raise InputError("Unexpected API record.")
            yield record
            count += 1
        if count >= total:
            break
        if not result["data"]:
            raise InputError("API pagination ended early.")
        page += 1


def export_snapshot(base_url: str, output: Path, captured_at: str, fetch=fetch_page, *, catalog: Path | None = None) -> int:
    """Export current state as one event per task. This is not historical activity."""
    captured_at = utc_timestamp(captured_at)
    organizations = {}
    for organization in records(base_url, "organizations", fetch):
        organizations[required_text(organization.get("id"), "organization id")] = required_text(
            organization.get("name"), "organization name")
    projects = {}
    for project in records(base_url, "projects", fetch):
        project_id = required_text(project.get("id"), "project id")
        organization_id = required_text(project.get("organizationId"), "organization id")
        projects[project_id] = (required_text(project.get("name"), "project name"),
                                organization_id, organizations.get(organization_id, ""))
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    count = 0
    try:
        with NamedTemporaryFile(mode="w", encoding="utf-8", newline="", dir=output.parent,
                                delete=False) as stream:
            temporary = Path(stream.name)
            writer = csv.writer(stream)
            writer.writerow(["event_id", "task_id", "project_id", "status", "occurred_at", "due_date",
                             "project_name", "task_title", "organization_id", "organization_name"])
            for task in records(base_url, "tasks", fetch):
                task_id = required_text(task.get("id"), "task id")
                project_id = required_text(task.get("projectId"), "project id")
                status = required_text(task.get("status"), "status")
                if status not in {"todo", "in_progress", "done"}:
                    raise InputError("Invalid task status.")
                event_id = hashlib.sha256(f"{task_id}:{captured_at}".encode()).hexdigest()
                name, organization_id, organization_name = projects.get(project_id, ("", "", ""))
                writer.writerow([event_id, task_id, project_id, status, captured_at,
                                 task.get("dueDate") or "", name,
                                 required_text(task.get("title"), "task title"), organization_id, organization_name])
                count += 1
        temporary.replace(output)
        if catalog is not None:
            catalog.parent.mkdir(parents=True, exist_ok=True)
            grouped = {org_id: [] for org_id in organizations}
            for project_id, (name, parent, _) in projects.items():
                if parent in grouped:
                    grouped[parent].append({"project_id": project_id, "project_name": name})
            catalog_data = {
                "captured_at": captured_at,
                "organizations": [
                    {"organization_id": org_id, "organization_name": org_name,
                     "projects": grouped[org_id]}
                    for org_id, org_name in organizations.items()
                ],
            }
            catalog.write_text(json.dumps(catalog_data, ensure_ascii=False), encoding="utf-8")
        return count
    finally:
        if temporary and temporary.exists():
            temporary.unlink()
