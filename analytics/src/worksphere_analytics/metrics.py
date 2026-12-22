"""Aggregate current task states into organization and project metrics."""
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict

from .source import SourceError

Status = Literal["todo", "in_progress", "done"]


class Organization(BaseModel):
    id: str
    name: str


class Project(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: str
    name: str
    organization_id: str

    @classmethod
    def from_record(cls, record: dict):
        return cls.model_validate({**record, "organization_id": record.get("organizationId")})


class Task(BaseModel):
    id: str
    title: str
    projectId: str
    status: Status
    dueDate: date | None = None


def build_analytics(records: tuple[list[dict], list[dict], list[dict]], as_of: date,
                    organization_id: str | None = None) -> dict:
    try:
        organizations = [Organization.model_validate(item) for item in records[0]]
        projects = [Project.from_record(item) for item in records[1]]
        tasks = [Task.model_validate(item) for item in records[2]]
    except ValueError as exc:
        raise SourceError("Invalid workspace records.") from exc

    orgs = {org.id: org for org in organizations}
    project_map = {project.id: project for project in projects}
    if any(p.organization_id not in orgs for p in projects) or any(t.projectId not in project_map for t in tasks):
        raise SourceError("Workspace records have missing references.")
    selected = [org for org in organizations if organization_id is None or org.id == organization_id]
    selected_ids = {org.id for org in selected}
    projects = [p for p in projects if p.organization_id in selected_ids]
    counts = {p.id: {"todo": 0, "in_progress": 0, "done": 0, "overdue": 0} for p in projects}
    task_rows = []
    for task in tasks:
        project = project_map[task.projectId]
        if project.id not in counts:
            continue
        row = counts[project.id]
        row[task.status] += 1
        if task.status != "done" and task.dueDate and task.dueDate < as_of:
            row["overdue"] += 1
        task_rows.append({"task_id": task.id, "task_title": task.title, "project_id": project.id,
                          "project_name": project.name, "organization_name": orgs[project.organization_id].name,
                          "status": task.status, "due_date": task.dueDate.isoformat() if task.dueDate else None})

    project_rows, workload = [], []
    summary = {"as_of": as_of.isoformat(), "total_tasks": 0, "completed": 0, "open_tasks": 0, "overdue": 0}
    for project in projects:
        c = counts[project.id]
        total = c["todo"] + c["in_progress"] + c["done"]
        item = {"project_id": project.id, "project_name": project.name,
                "organization_id": project.organization_id, "organization_name": orgs[project.organization_id].name,
                "total_tasks": total, "completed": c["done"], "open_tasks": total - c["done"],
                "overdue": c["overdue"], "completion_rate": c["done"] / total if total else 0,
                "activity_events": total}
        project_rows.append(item)
        workload.append({"project_id": project.id, "project_name": project.name,
                         "organization_id": project.organization_id, "total_tasks": total, **c})
        for key in ("total_tasks", "completed", "open_tasks", "overdue"):
            summary[key] += item[key]

    catalog = {"organizations": [
        {"organization_id": org.id, "organization_name": org.name,
         "projects": [{"project_id": p.id, "project_name": p.name} for p in projects if p.organization_id == org.id]}
        for org in selected
    ]}
    return {"report": {"summary": summary, "projects": project_rows}, "tasks": task_rows,
            "catalog": catalog, "workload": workload}
