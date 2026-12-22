from datetime import date

from fastapi.testclient import TestClient
import httpx
import pytest

from worksphere_analytics.main import create_app
from worksphere_analytics.metrics import build_analytics
from worksphere_analytics.source import SourceError, load_workspace


@pytest.fixture
def records():
    return (
        [{"id": "o1", "name": "Studio"}, {"id": "o2", "name": "Group"}],
        [{"id": "p1", "name": "Website", "organizationId": "o1"},
         {"id": "p2", "name": "Mobile", "organizationId": "o2"},
         {"id": "p3", "name": "New", "organizationId": "o1"}],
        [{"id": "t1", "title": "Design", "projectId": "p1", "status": "done", "dueDate": "2026-01-01"},
         {"id": "t2", "title": "Review", "projectId": "p1", "status": "in_progress", "dueDate": "2026-01-01"},
         {"id": "t3", "title": "Build", "projectId": "p2", "status": "todo"}],
    )


def test_metrics_and_empty_projects(records):
    result = build_analytics(records, date(2026, 1, 6))
    assert result["report"]["summary"] == {
        "as_of": "2026-01-06", "total_tasks": 3, "completed": 1, "open_tasks": 2, "overdue": 1,
    }
    assert result["report"]["projects"][0]["completion_rate"] == 0.5
    assert result["workload"][0]["in_progress"] == 1
    assert result["workload"][2]["total_tasks"] == 0
    assert result["tasks"][0]["organization_name"] == "Studio"


def test_organization_filter(records):
    result = build_analytics(records, date(2026, 1, 6), "o1")
    assert result["report"]["summary"]["total_tasks"] == 2
    assert len(result["catalog"]["organizations"]) == 1
    assert len(result["report"]["projects"]) == 2
    assert build_analytics(records, date(2026, 1, 6), "missing")["tasks"] == []


def test_endpoints(records):
    client = TestClient(create_app(lambda: records))
    assert client.get("/health").json()["status"] == "ok"
    params = {"organization_id": "o1", "as_of": "2026-01-06"}
    assert client.get("/api/v1/analytics/overview", params=params).json()["overdue"] == 1
    assert len(client.get("/api/v1/analytics/projects", params=params).json()["data"]) == 2
    assert client.get("/api/v1/analytics/workload", params=params).json()["data"][0]["done"] == 1
    assert len(client.get("/api/v1/analytics/dashboard", params=params).json()["tasks"]) == 2
    assert client.get("/api/v1/analytics/overview", params={"as_of": "invalid"}).status_code == 422


def test_incomplete_records_and_source_failure(records):
    records[2].append({"id": "t4", "title": "Missing", "projectId": "unknown", "status": "todo"})
    with pytest.raises(SourceError):
        build_analytics(records, date.today())
    client = TestClient(create_app(lambda: records))
    assert client.get("/api/v1/analytics/dashboard").status_code == 502


def test_source_pagination(monkeypatch):
    original_client = httpx.Client
    calls = []

    def respond(request):
        calls.append((request.url.path, request.url.params["page"]))
        resource = request.url.path.rsplit("/", 1)[-1]
        if resource == "organizations":
            page = request.url.params["page"]
            return httpx.Response(200, json={"data": [{"id": page, "name": page}], "meta": {"total": 2}})
        return httpx.Response(200, json={"data": [], "meta": {"total": 0}})

    monkeypatch.setattr(httpx, "Client", lambda **kwargs: original_client(transport=httpx.MockTransport(respond), **kwargs))
    organizations, projects, tasks = load_workspace()
    assert len(organizations) == 2
    assert projects == tasks == []
    assert len(calls) == 4
