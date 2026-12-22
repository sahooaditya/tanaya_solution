"""HTTP endpoints for current WorkSphere analytics."""
from datetime import date, datetime, timezone
from typing import Callable

from fastapi import Depends, FastAPI, HTTPException, Query

from .metrics import build_analytics
from .responses import Dashboard, ProjectList, Summary, WorkloadList
from .source import SourceError, load_workspace


def create_app(loader: Callable = load_workspace) -> FastAPI:
    app = FastAPI(title="WorkSphere Analytics", version="0.1.0",
                  description="Current workspace project and task analytics.")

    def analytics(organization_id: str | None = Query(default=None, min_length=1),
                  as_of: date | None = None) -> dict:
        try:
            return build_analytics(loader(), as_of or datetime.now(timezone.utc).date(), organization_id)
        except SourceError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "worksphere-analytics"}

    @app.get("/api/v1/analytics/dashboard", response_model=Dashboard)
    def dashboard(data: dict = Depends(analytics)):
        return data

    @app.get("/api/v1/analytics/overview", response_model=Summary)
    def overview(data: dict = Depends(analytics)):
        return data["report"]["summary"]

    @app.get("/api/v1/analytics/projects", response_model=ProjectList)
    def projects(data: dict = Depends(analytics)):
        return {"data": data["report"]["projects"]}

    @app.get("/api/v1/analytics/workload", response_model=WorkloadList)
    def workload(data: dict = Depends(analytics)):
        return {"data": data["workload"]}

    return app


app = create_app()
