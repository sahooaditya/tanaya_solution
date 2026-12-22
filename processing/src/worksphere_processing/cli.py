import argparse
import json
import sqlite3
import sys
from datetime import date, datetime, timezone
from pathlib import Path

from .knowledge import process_knowledge
from .reporting import generate_report
from .snapshot import export_snapshot
from .workspace_knowledge import index_workspace, search_knowledge


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="WorkSphere offline processing")
    commands = parser.add_subparsers(dest="command", required=True)
    report = commands.add_parser("report", help="Generate CSV and JSON task reports")
    report.add_argument("--input", type=Path, required=True)
    report.add_argument("--output", type=Path, required=True)
    report.add_argument("--as-of", type=date.fromisoformat, default=datetime.now(timezone.utc).date())
    report.add_argument("--skip-invalid", action="store_true")
    knowledge = commands.add_parser("knowledge", help="Prepare local knowledge features")
    knowledge.add_argument("--input", type=Path, required=True)
    knowledge.add_argument("--checkpoint", type=Path, required=True)
    knowledge.add_argument("--chunk-size", type=int, default=120)
    knowledge.add_argument("--overlap", type=int, default=20)
    knowledge.add_argument("--batch-size", type=int, default=16)
    snapshot = commands.add_parser("snapshot", help="Export current tasks from the WorkSphere API")
    snapshot.add_argument("--base-url", default="http://localhost:4000/api/v1")
    snapshot.add_argument("--output", type=Path, required=True)
    snapshot.add_argument("--catalog", type=Path, help="Also export all organizations and projects as JSON")
    snapshot.add_argument("--captured-at", required=True, help="ISO timestamp with timezone")
    index = commands.add_parser("workspace-index", help="Index current project and task records")
    index.add_argument("--base-url", default="http://localhost:4000/api/v1")
    index.add_argument("--checkpoint", type=Path, required=True, help="Dedicated workspace index")
    search = commands.add_parser("knowledge-search", help="Search a local knowledge index")
    search.add_argument("--checkpoint", type=Path, required=True)
    search.add_argument("--organization", required=True)
    search.add_argument("--query", required=True)
    search.add_argument("--limit", type=int, default=10)
    args = parser.parse_args(argv)
    try:
        if args.command == "report":
            result = generate_report(args.input, args.output, args.as_of, args.skip_invalid)
        elif args.command == "knowledge":
            result = process_knowledge(args.input, args.checkpoint, size=args.chunk_size,
                                       overlap=args.overlap, batch_size=args.batch_size)
        elif args.command == "workspace-index":
            result = index_workspace(args.base_url, args.checkpoint)
        elif args.command == "knowledge-search":
            result = {"results": search_knowledge(args.checkpoint, args.organization, args.query, args.limit)}
        else:
            result = {"exported_tasks": export_snapshot(args.base_url, args.output, args.captured_at, catalog=args.catalog)}
        print(json.dumps(result))
        return 1 if result.get("failed", 0) or result.get("invalid", 0) else 0
    except (OSError, ValueError, UnicodeError, sqlite3.Error) as exc:
        # Validation errors are authored messages. File errors omit paths and source data.
        from .validation import InputError
        message = str(exc) if isinstance(exc, InputError) else "Processing failed. Check file paths and settings."
        print(message, file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
