import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import date
from pathlib import Path

from worksphere_processing.cli import main
from worksphere_processing.knowledge import Throttled, chunks, features, process_knowledge
from worksphere_processing.reporting import generate_report
from worksphere_processing.snapshot import export_snapshot
from worksphere_processing.validation import InputError


class ProcessingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.addCleanup(self.temp.cleanup)
        self.samples = Path(__file__).resolve().parents[1] / "samples"

    def test_report_latest_state_duplicates_and_overdue(self):
        result = generate_report(self.samples / "task_activity_v1.csv", self.root / "out", date(2026, 1, 6))
        self.assertEqual(result["total_tasks"], 3)
        self.assertEqual(result["completed"], 1)
        self.assertEqual(result["overdue"], 1)
        self.assertEqual(result["duplicate_events"], 1)
        report = json.loads((self.root / "out/report.json").read_text())
        self.assertEqual(report["projects"][0]["completion_rate"], 0.5)
        self.assertEqual(report["projects"][0]["project_name"], "Website Development")
        self.assertEqual(report["projects"][0]["organization_name"], "Example Studio")
        tasks = [json.loads(line) for line in (self.root / "out/tasks.jsonl").read_text(encoding="utf-8").splitlines()]
        self.assertEqual(tasks[0]["task_title"], "Design homepage")
        self.assertEqual(tasks[0]["status"], "done")
        self.assertTrue((self.root / "out/report.csv").exists())

    def test_invalid_and_conflicting_duplicate(self):
        source = self.root / "events.csv"
        source.write_text("event_id,task_id,project_id,status,occurred_at\n"
                          "e,t,p,todo,2026-01-01T00:00:00Z\n"
                          "e,t,p,done,2026-01-01T00:00:00Z\n", encoding="utf-8")
        with self.assertRaises(InputError):
            generate_report(source, self.root / "out", date(2026, 1, 2))
        result = generate_report(source, self.root / "out", date(2026, 1, 2), skip_invalid=True)
        self.assertEqual(result["invalid_rows"], 1)

    def test_time_boundary_and_future_events(self):
        result = generate_report(self.samples / "task_activity_v1.csv", self.root / "out", date(2026, 1, 5))
        self.assertEqual(result["overdue"], 0)  # Due today is not overdue.
        result = generate_report(self.samples / "task_activity_v1.csv", self.root / "out", date(2026, 1, 2))
        self.assertEqual(result["future_events"], 2)
        self.assertEqual(result["completed"], 0)

    def test_missing_file_and_invalid_settings(self):
        self.assertEqual(main(["report", "--input", str(self.root / "missing"), "--output", str(self.root / "out")]), 1)
        with self.assertRaises(ValueError):
            chunks("a b", 2, 2)

    def test_knowledge_resume_and_features(self):
        checkpoint = self.root / "state.sqlite"
        source = self.samples / "knowledge_v1.jsonl"
        first = process_knowledge(source, checkpoint)
        second = process_knowledge(source, checkpoint)
        self.assertEqual(first["indexed"], 2)
        self.assertEqual(second["unchanged"], 2)
        self.assertEqual(features("Project review"), features("Project review"))
        self.assertEqual(chunks("one two three four", 3, 1), ["one two three", "three four"])
        with closing(sqlite3.connect(checkpoint)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM chunks").fetchone()[0], 2)

    def test_throttling_partial_failure_and_recovery(self):
        source = self.samples / "knowledge_v1.jsonl"
        checkpoint = self.root / "state.sqlite"
        calls = 0
        def provider(text):
            nonlocal calls
            calls += 1
            if calls <= 3:
                raise Throttled()
            return features(text)
        result = process_knowledge(source, checkpoint, provider=provider, sleep=lambda _: None)
        self.assertEqual(result["failed"], 1)
        self.assertEqual(result["retries"], 2)
        recovered = process_knowledge(source, checkpoint)
        self.assertEqual(recovered["indexed"], 1)
        self.assertEqual(recovered["unchanged"], 1)

    def test_malformed_and_empty_documents(self):
        source = self.root / "docs.jsonl"
        source.write_text('not json\n{"text":""}\n', encoding="utf-8")
        result = process_knowledge(source, self.root / "state.sqlite")
        self.assertEqual(result["invalid"], 2)

    def test_api_snapshot_pagination_and_failure(self):
        def fetch(url):
            if "/organizations?" in url:
                return {"data": [{"id": "o1", "name": "Studio"}], "meta": {"total": 1}}
            if "/projects?" in url:
                return {"data": [{"id": "p1", "name": "Website Development", "organizationId": "o1"}], "meta": {"total": 1}}
            page = 2 if "page=2" in url else 1
            return {"data": [{"id": f"t{page}", "projectId": "p1", "status": "todo", "title": f"Task {page}"}],
                    "meta": {"total": 2}}
        output = self.root / "snapshot.csv"
        catalog = self.root / "organizations.json"
        self.assertEqual(export_snapshot("http://example.test/api", output, "2026-01-01T00:00:00Z", fetch, catalog=catalog), 2)
        original = output.read_text()
        self.assertIn("Website Development", original)
        self.assertIn("Task 1", original)
        self.assertIn("Studio", original)
        self.assertEqual(json.loads(catalog.read_text(encoding="utf-8"))["organizations"][0]["organization_name"], "Studio")
        with self.assertRaises(InputError):
            export_snapshot("http://example.test/api", output, "2026-01-01T00:00:00Z",
                            lambda _: {"data": [], "meta": {"total": 1}})
        self.assertEqual(output.read_text(), original)

    def test_stale_document_does_not_replace_newer_version(self):
        checkpoint = self.root / "state.sqlite"
        source = self.root / "docs.jsonl"
        document = {"organization_id": "org", "document_id": "d", "source_ref": "projects/p",
                    "updated_at": "2026-01-02T00:00:00Z", "text": "New project"}
        source.write_text(json.dumps(document) + "\n", encoding="utf-8")
        process_knowledge(source, checkpoint)
        document.update(updated_at="2026-01-01T00:00:00Z", text="Old project")
        source.write_text(json.dumps(document) + "\n", encoding="utf-8")
        self.assertEqual(process_knowledge(source, checkpoint)["stale"], 1)
        self.assertTrue(any(features("Project review")))


if __name__ == "__main__":
    unittest.main()
