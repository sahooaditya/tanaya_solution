"""Prepare and search project knowledge using the local feature provider."""
import json
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory

from .knowledge import DIMENSIONS, features, process_knowledge
from .snapshot import fetch_page, records
from .validation import InputError, required_text


def index_workspace(base_url: str, checkpoint: Path, fetch=fetch_page) -> dict:
    organizations = {required_text(o.get("id"), "organization id"):
                     required_text(o.get("name"), "organization name")
                     for o in records(base_url, "organizations", fetch)}
    projects = {}
    with TemporaryDirectory() as directory:
        source = Path(directory) / "workspace.jsonl"
        with source.open("w", encoding="utf-8") as stream:
            def write(org, doc_id, ref, updated, text):
                stream.write(json.dumps({"organization_id": org, "document_id": doc_id,
                    "source_ref": ref, "updated_at": updated or "1970-01-01T00:00:00Z",
                    "text": text}, ensure_ascii=False) + "\n")

            for project in records(base_url, "projects", fetch):
                pid = required_text(project.get("id"), "project id")
                org = required_text(project.get("organizationId"), "organization id")
                name = required_text(project.get("name"), "project name")
                if org not in organizations:
                    raise InputError("Project organization is missing.")
                projects[pid] = (org, name)
                write(org, "project:" + pid, "projects/" + pid, project.get("updatedAt"),
                      f"Organization: {organizations[org]}. Project: {name}.")
            for task in records(base_url, "tasks", fetch):
                tid = required_text(task.get("id"), "task id")
                pid = required_text(task.get("projectId"), "project id")
                if pid not in projects:
                    raise InputError("Task project is missing.")
                org, name = projects[pid]
                title = required_text(task.get("title"), "task title")
                status = required_text(task.get("status"), "task status")
                write(org, "task:" + tid, "tasks/" + tid, task.get("updatedAt"),
                      f"Project: {name}. Task: {title}. Status: {status}.")
        checkpoint.parent.mkdir(parents=True, exist_ok=True)
        db = sqlite3.connect(checkpoint)
        try:
            tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            if tables and "workspace_index" not in tables:
                raise InputError("Use a dedicated workspace checkpoint.")
            with db:
                db.execute("CREATE TABLE IF NOT EXISTS workspace_index (version INTEGER PRIMARY KEY)")
                db.execute("INSERT OR IGNORE INTO workspace_index VALUES (1)")
        finally:
            db.close()
        result = process_knowledge(source, checkpoint)
        if not result["failed"] and not result["invalid"]:
            # This checkpoint is dedicated to the workspace catalog.
            db = sqlite3.connect(checkpoint)
            try:
                with db:
                    db.execute("CREATE TEMP TABLE current_docs (org TEXT, doc TEXT, PRIMARY KEY(org,doc))")
                    with source.open(encoding="utf-8") as stream:
                        db.executemany("INSERT INTO current_docs VALUES (?,?)",
                            ((d["organization_id"], d["document_id"]) for d in map(json.loads, stream)))
                    db.execute("""DELETE FROM chunks WHERE NOT EXISTS
                        (SELECT 1 FROM current_docs c WHERE c.org=chunks.organization_id AND c.doc=chunks.document_id)""")
                    db.execute("""DELETE FROM documents WHERE NOT EXISTS
                        (SELECT 1 FROM current_docs c WHERE c.org=documents.organization_id AND c.doc=documents.document_id)""")
            finally:
                db.close()
        return result


def search_knowledge(checkpoint: Path, organization: str, query: str, limit: int = 10) -> list[dict]:
    organization = required_text(organization, "organization")
    query = required_text(query, "query", 500)
    if not 1 <= limit <= 50:
        raise InputError("Limit must be between 1 and 50.")
    query_vector = features(query)
    db = sqlite3.connect(checkpoint.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        best = {}
        for doc, ref, position, content, vector in db.execute("""
            SELECT d.document_id,d.source_ref,c.position,c.content,c.vector
            FROM documents d JOIN chunks c
              ON d.organization_id=c.organization_id AND d.document_id=c.document_id
            WHERE d.organization_id=? AND d.status='ready' AND d.version='hash-tokens-v1'
        """, (organization,)):
            values = json.loads(vector)
            if len(values) != DIMENSIONS:
                continue
            score = sum(a * b for a, b in zip(query_vector, values))
            if score > 0 and (doc not in best or score > best[doc]["score"]):
                best[doc] = {"document_id": doc, "source_ref": ref, "chunk": position,
                             "text": content, "score": score}
        return [{**row, "score": round(row["score"], 4)} for row in
                sorted(best.values(), key=lambda row: (-row["score"], row["document_id"]))[:limit]]
    finally:
        db.close()
