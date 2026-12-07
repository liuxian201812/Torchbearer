"""Scoped scientific briefs, bibliography records and pinned claim revisions."""

from contextlib import closing
from hashlib import sha256
import json
from pathlib import Path
import sqlite3

from .graph import node_id


def literature_records(path: Path):
    """Map a CSL-JSON bibliography to searchable, individually scoped records."""
    entries = json.loads(path.read_text(encoding="utf-8"))
    for item in entries:
        identity = str(item["id"])
        # Retain bibliographic metadata only. Notes and local attachment paths in
        # a reference manager export may contain the researcher's own argument.
        fields = ("id", "type", "title", "author", "issued", "container-title",
                  "volume", "issue", "page", "DOI", "URL", "version")
        citation = {field: item[field] for field in fields if field in item}
        record = json.dumps(citation, sort_keys=True, ensure_ascii=False)
        yield {
            "id": f"csl:{identity}", "kind": "bibliographic_record",
            "title": citation["title"], "text": citation.get("DOI", ""),
            "citation": citation, "provenance": {
                "format": "CSL-JSON", "source_id": identity,
                "metadata_sha256": sha256(record.encode()).hexdigest(),
            },
        }


def memory_records(path: Path, revisions: list[dict]):
    """Read only the host-selected revisions from the runtime's claim store."""
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        for ref in revisions:
            identity, number = ref["id"], ref["revision"]
            if type(number) is not int or number < 1:
                raise ValueError("Each memory record needs an exact positive integer revision")
            row = db.execute("SELECT body FROM claims WHERE id=? AND revision=?",
                             (identity, number)).fetchone()
            if row is None:
                raise ValueError(f"Unknown claim revision: {identity} at revision {number}")
            claim = json.loads(row[0])
            yield {
                "id": node_id("claim_revision", identity, number),
                "kind": "claim_revision", "title": identity,
                "text": claim["statement"], "assumptions": claim["assumptions"],
                "outcome": claim["outcome"],
                "provenance": {"claim_id": identity, "revision": number},
            }


class ReadOnlyKnowledge:
    def __init__(self, corpus_path: str | Path, allowed_ids: list[str], *,
                 bibliography_path=None, memory_path=None, claim_revisions=()):
        corpus = json.loads(Path(corpus_path).read_text(encoding="utf-8"))
        rows = list(corpus["records"])
        if bibliography_path:
            rows.extend(literature_records(Path(bibliography_path)))
        allowed = list(allowed_ids)
        if claim_revisions:
            if not memory_path:
                raise ValueError("A scope granting claim revisions requires --memory")
            selected = list(memory_records(Path(memory_path), claim_revisions))
            rows.extend(selected)
            allowed.extend(row["id"] for row in selected)
        self.records = {r["id"]: r for r in rows}
        if len(self.records) != len(rows):
            raise ValueError("Record IDs must be unique across the supplied sources")
        self.allowed = frozenset(allowed)
        if self.allowed - self.records.keys():
            raise ValueError("The scope refers to unknown records")

    def search(self, query: str, limit: int = 10) -> list[dict]:
        if type(limit) is not int or not 1 <= limit <= 50:
            raise ValueError("Use an integer limit from 1 to 50")
        words = query.casefold().split()
        output = []
        for key in sorted(self.allowed):
            row = self.records[key]
            searchable = (row.get("title", "") + " " + row.get("text", "")).casefold()
            if all(word in searchable for word in words):
                output.append({"id": key, "title": row.get("title", ""), "kind": row["kind"]})
        return output[:limit]

    def read(self, record_id: str) -> dict:
        if record_id not in self.allowed:
            raise PermissionError("Record is outside this agent's supplied scope")
        return self.records[record_id].copy()
