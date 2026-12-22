import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from worksphere_processing.workspace_knowledge import index_workspace, search_knowledge
from worksphere_processing.validation import InputError


class WorkspaceKnowledgeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.index = Path(self.temp.name) / "workspace.sqlite"
        self.data = {
            "organizations": [{"id": "o1", "name": "Studio"}, {"id": "o2", "name": "Group"}],
            "projects": [{"id": "p1", "name": "Website", "organizationId": "o1"},
                         {"id": "p2", "name": "Mobile", "organizationId": "o2"}],
            "tasks": [{"id": "t1", "projectId": "p1", "title": "Homepage design", "status": "done"},
                      {"id": "t2", "projectId": "p2", "title": "Navigation", "status": "todo"}],
        }

    def fetch(self, url):
        resource = url.split("?")[0].rsplit("/", 1)[-1]
        return {"data": self.data[resource], "meta": {"total": len(self.data[resource])}}

    def test_index_search_resume_and_removed_records(self):
        first = index_workspace("http://example.test", self.index, self.fetch)
        self.assertEqual(first["indexed"], 4)
        self.assertEqual(index_workspace("http://example.test", self.index, self.fetch)["unchanged"], 4)
        results = search_knowledge(self.index, "o1", "Homepage design")
        self.assertTrue(any(row["source_ref"] == "tasks/t1" for row in results))
        self.assertTrue(all(row["source_ref"] != "tasks/t2" for row in results))
        self.data["tasks"].pop(0)
        index_workspace("http://example.test", self.index, self.fetch)
        with closing(sqlite3.connect(self.index)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM documents WHERE document_id='task:t1'").fetchone()[0], 0)

    def test_rejects_unrelated_checkpoint(self):
        with closing(sqlite3.connect(self.index)) as db:
            db.execute("CREATE TABLE existing (id INTEGER)")
        with self.assertRaises(InputError):
            index_workspace("http://example.test", self.index, self.fetch)

    def test_missing_project_fails_before_index_update(self):
        self.data["tasks"][0]["projectId"] = "missing"
        with self.assertRaises(InputError):
            index_workspace("http://example.test", self.index, self.fetch)
        self.assertFalse(self.index.exists())
