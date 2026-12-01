"""Serve a host-scoped read-only corpus using the official MCP Python v1 SDK."""

import argparse
import json
from typing import Annotated

from .knowledge import ReadOnlyKnowledge
from .role_prompts import PROMPTS


def create_server(corpus_path: str, scope_path: str, *, bibliography_path=None, memory_path=None):
    from mcp.server.fastmcp import FastMCP
    from pydantic import Field

    with open(scope_path, encoding="utf-8") as f:
        scope = json.load(f)
    knowledge = ReadOnlyKnowledge(
        corpus_path, scope["allowed_record_ids"], bibliography_path=bibliography_path,
        memory_path=memory_path, claim_revisions=scope.get("claim_revisions", ()),
    )
    server = FastMCP("Torchbearer Knowledge")

    @server.tool()
    def search_records(query: str, limit: Annotated[int, Field(strict=True, ge=1, le=50)] = 10) -> list[dict]:
        """Search records visible in the host-assigned scientific context."""
        return knowledge.search(query, limit)

    @server.tool()
    def read_record(record_id: str) -> dict:
        """Read one allowed claim, source card or scientific brief by stable ID."""
        return knowledge.read(record_id)

    for prompt in PROMPTS:
        server.prompt()(prompt)

    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--corpus", required=True)
    parser.add_argument("--scope", required=True)
    parser.add_argument("--bibliography", help="CSL-JSON bibliography for scoped literature lookup")
    parser.add_argument("--memory", help="Read-only runtime database for scoped claim revisions")
    args = parser.parse_args()
    try:
        server = create_server(args.corpus, args.scope, bibliography_path=args.bibliography, memory_path=args.memory)
    except ModuleNotFoundError as exc:
        if exc.name == "mcp" or (exc.name and exc.name.startswith("mcp.")):
            parser.error("Install the optional MCP dependency: pip install 'mcp>=1.12,<2'")
        raise
    server.run(transport="stdio")


if __name__ == "__main__":
    main()
