import hashlib
import json
import math
import re
import sqlite3
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from .validation import InputError, required_text, utc_timestamp

VERSION = "hash-tokens-v1"
DIMENSIONS = 64
MAX_LINE = 150_000


@dataclass(frozen=True)
class Document:
    organization_id: str
    document_id: str
    source_ref: str
    updated_at: str
    text: str


def parse_document(value: object) -> Document:
    if not isinstance(value, dict):
        raise InputError("Document must be an object.")
    return Document(
        required_text(value.get("organization_id"), "organization_id"),
        required_text(value.get("document_id"), "document_id"),
        required_text(value.get("source_ref"), "source_ref", 500),
        utc_timestamp(value.get("updated_at")),
        " ".join(required_text(value.get("text"), "text", 100_000).split()),
    )


def chunks(text: str, size: int = 120, overlap: int = 20) -> list[str]:
    if size < 1 or not 0 <= overlap < size:
        raise ValueError("Chunk size must exceed nonnegative overlap.")
    words = text.split()
    result = []
    for start in range(0, len(words), size - overlap):
        result.append(" ".join(words[start:start + size]))
        if start + size >= len(words):
            break
    return result


def features(text: str) -> list[float]:
    """Deterministic normalized token hashing, suitable for a local baseline."""
    vector = [0.0] * DIMENSIONS
    for token in re.findall(r"\w+", text.casefold()):
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        vector[int.from_bytes(digest[:4], "big") % DIMENSIONS] += 1 if digest[4] & 1 else -1
    norm = math.sqrt(sum(v * v for v in vector))
    return [v / norm for v in vector] if norm else vector


class Throttled(Exception):
    """A feature provider can request a bounded retry."""


def process_knowledge(source: Path, checkpoint: Path, *, size: int = 120, overlap: int = 20,
                      batch_size: int = 16, provider: Callable = features,
                      version: str = VERSION, sleep: Callable = time.sleep) -> dict:
    if batch_size < 1 or size < 1 or not 0 <= overlap < size:
        raise ValueError("Invalid batch or chunk settings.")
    checkpoint.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(checkpoint)
    counts = {"indexed": 0, "unchanged": 0, "stale": 0, "invalid": 0, "failed": 0, "retries": 0}
    try:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS documents (
                organization_id TEXT, document_id TEXT, source_ref TEXT, updated_at TEXT,
                fingerprint TEXT, version TEXT, status TEXT,
                PRIMARY KEY (organization_id, document_id));
            CREATE TABLE IF NOT EXISTS chunks (
                organization_id TEXT, document_id TEXT, position INTEGER, content TEXT, vector TEXT,
                PRIMARY KEY (organization_id, document_id, position));
        """)
        with source.open(encoding="utf-8-sig") as stream:
            while line := stream.readline(MAX_LINE + 1):
                if len(line) > MAX_LINE:
                    while line and not line.endswith("\n"):
                        line = stream.readline(MAX_LINE + 1)
                    counts["invalid"] += 1
                    continue
                try:
                    doc = parse_document(json.loads(line))
                except (ValueError, TypeError):
                    counts["invalid"] += 1
                    continue
                key = (doc.organization_id, doc.document_id)
                fingerprint = hashlib.sha256(json.dumps(
                    [doc.__dict__, size, overlap, version], sort_keys=True
                ).encode()).hexdigest()
                prior = db.execute("SELECT fingerprint,status,updated_at FROM documents WHERE organization_id=? AND document_id=?", key).fetchone()
                if prior and doc.updated_at < prior[2]:
                    counts["stale"] += 1
                    continue
                if prior and prior[:2] == (fingerprint, "ready"):
                    counts["unchanged"] += 1
                    continue
                pieces = chunks(doc.text, size, overlap)
                vectors = []
                try:
                    for offset in range(0, len(pieces), batch_size):
                        for piece in pieces[offset:offset + batch_size]:
                            for attempt in range(3):
                                try:
                                    vector = provider(piece)
                                    if not vector or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in vector):
                                        raise ValueError("Invalid feature vector.")
                                    vectors.append(vector)
                                    break
                                except Throttled:
                                    if attempt == 2:
                                        raise
                                    counts["retries"] += 1
                                    sleep(0.1 * 2 ** attempt)
                except Exception:
                    with db:
                        db.execute("INSERT OR REPLACE INTO documents VALUES (?,?,?,?,?,?,?)",
                                   (*key, doc.source_ref, doc.updated_at, fingerprint, version, "failed"))
                    counts["failed"] += 1
                    continue
                with db:
                    db.execute("DELETE FROM chunks WHERE organization_id=? AND document_id=?", key)
                    db.executemany("INSERT INTO chunks VALUES (?,?,?,?,?)",
                                   [(*key, i, piece, json.dumps(vector)) for i, (piece, vector) in enumerate(zip(pieces, vectors))])
                    db.execute("INSERT OR REPLACE INTO documents VALUES (?,?,?,?,?,?,?)",
                               (*key, doc.source_ref, doc.updated_at, fingerprint, version, "ready"))
                counts["indexed"] += 1
        return counts
    finally:
        db.close()
