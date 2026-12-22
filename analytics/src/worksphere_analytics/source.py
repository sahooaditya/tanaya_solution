"""Read current workspace records from the WorkSphere business API."""
import os

import httpx


class SourceError(Exception):
    """The workspace API could not provide a complete snapshot."""


def load_workspace() -> tuple[list[dict], list[dict], list[dict]]:
    base = os.environ.get("WORKSPHERE_API_URL", "http://localhost:4000").rstrip("/")
    if not base.endswith("/api/v1"):
        base += "/api/v1"

    def read_resource(client: httpx.Client, resource: str) -> list[dict]:
        items = []
        page = 1
        while True:
            response = client.get(f"{base}/{resource}", params={"page": page, "limit": 100})
            response.raise_for_status()
            payload = response.json()
            data = payload.get("data") if isinstance(payload, dict) else None
            meta = payload.get("meta") if isinstance(payload, dict) else None
            total = meta.get("total") if isinstance(meta, dict) else None
            if not isinstance(data, list) or not isinstance(total, int) or total < 0:
                raise SourceError("Invalid workspace response.")
            if not all(isinstance(item, dict) for item in data):
                raise SourceError("Invalid workspace record.")
            items.extend(data)
            if len(items) >= total:
                return items
            if not data:
                raise SourceError("Incomplete workspace response.")
            page += 1

    try:
        with httpx.Client(timeout=10) as client:
            return tuple(read_resource(client, name) for name in ("organizations", "projects", "tasks"))
    except (httpx.HTTPError, ValueError) as exc:
        raise SourceError("Workspace API is unavailable.") from exc
