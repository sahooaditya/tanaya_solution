"""Response shapes exposed by the analytics API."""
from pydantic import BaseModel

from .metrics import Status


class Summary(BaseModel):
    as_of: str
    total_tasks: int
    completed: int
    open_tasks: int
    overdue: int


class ProjectMetric(BaseModel):
    project_id: str
    project_name: str
    organization_id: str
    organization_name: str
    total_tasks: int
    completed: int
    open_tasks: int
    overdue: int
    completion_rate: float
    activity_events: int


class TaskRow(BaseModel):
    task_id: str
    task_title: str
    project_id: str
    project_name: str
    organization_name: str
    status: Status
    due_date: str | None


class CatalogProject(BaseModel):
    project_id: str
    project_name: str


class CatalogOrganization(BaseModel):
    organization_id: str
    organization_name: str
    projects: list[CatalogProject]


class Catalog(BaseModel):
    organizations: list[CatalogOrganization]


class Workload(BaseModel):
    project_id: str
    project_name: str
    organization_id: str
    total_tasks: int
    todo: int
    in_progress: int
    done: int
    overdue: int


class Report(BaseModel):
    summary: Summary
    projects: list[ProjectMetric]


class Dashboard(BaseModel):
    report: Report
    tasks: list[TaskRow]
    catalog: Catalog
    workload: list[Workload]


class ProjectList(BaseModel):
    data: list[ProjectMetric]


class WorkloadList(BaseModel):
    data: list[Workload]
