from dataclasses import dataclass
from datetime import date, datetime, timezone


class InputError(ValueError):
    """A safe validation message that contains no source content."""


@dataclass(frozen=True)
class TaskEvent:
    event_id: str
    task_id: str
    project_id: str
    status: str
    occurred_at: str
    due_date: str | None
    project_name: str | None = None
    task_title: str | None = None
    organization_id: str | None = None
    organization_name: str | None = None


def required_text(value: object, field: str, limit: int = 160) -> str:
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit:
        raise InputError(f"Invalid {field}.")
    return value.strip()


def utc_timestamp(value: object) -> str:
    text = required_text(value, "timestamp", 64)
    try:
        timestamp = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if timestamp.tzinfo is None:
            raise ValueError()
        return timestamp.astimezone(timezone.utc).isoformat(timespec="microseconds")
    except ValueError as exc:
        raise InputError("Timestamp must include a timezone.") from exc


def parse_event(row: dict) -> TaskEvent:
    if None in row:
        raise InputError("Unexpected CSV columns.")
    status = required_text(row.get("status"), "status")
    if status not in {"todo", "in_progress", "done"}:
        raise InputError("Invalid status.")
    due = row.get("due_date")
    if due:
        try:
            due = date.fromisoformat(due.strip()).isoformat()
        except (ValueError, AttributeError) as exc:
            raise InputError("Invalid due_date; use YYYY-MM-DD.") from exc
    return TaskEvent(
        required_text(row.get("event_id"), "event_id"),
        required_text(row.get("task_id"), "task_id"),
        required_text(row.get("project_id"), "project_id"),
        status, utc_timestamp(row.get("occurred_at")), due or None,
        required_text(row["project_name"], "project_name") if row.get("project_name") else None,
        required_text(row["task_title"], "task_title") if row.get("task_title") else None,
        required_text(row["organization_id"], "organization_id") if row.get("organization_id") else None,
        required_text(row["organization_name"], "organization_name") if row.get("organization_name") else None,
    )
