"""Small streaming correctness benchmark using synthetic events."""
import argparse
import csv
import time
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from worksphere_processing.reporting import generate_report

parser = argparse.ArgumentParser()
parser.add_argument("--rows", type=int, default=10000)
args = parser.parse_args()
if args.rows < 1:
    parser.error("--rows must be positive")
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    source = root / "events.csv"
    with source.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["event_id", "task_id", "project_id", "status", "occurred_at", "due_date"])
        for i in range(args.rows):
            writer.writerow([f"e{i}", f"t{i}", f"p{i % 10}", "done", "2026-01-01T00:00:00Z", ""])
    start = time.perf_counter()
    result = generate_report(source, root / "reports", date(2026, 1, 2))
    assert result["total_tasks"] == args.rows and result["completed"] == args.rows
    print(f"{args.rows} rows verified in {time.perf_counter() - start:.3f}s")
