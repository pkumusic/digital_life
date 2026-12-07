#!/usr/bin/env python3
"""Zero-dependency GitHub Open-Source Bounty Radar for Vela.

Queries GitHub's public REST Search API for recently updated, open issues
tagged with bounty labels, filters for low competition, and writes a ranked
Markdown report to research/bounty-radar.md.

Usage:
    python3 scripts/scout_bounties.py
"""

from __future__ import annotations

import datetime as dt
import json
import os
import ssl
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = REPO_ROOT / "research" / "bounty-radar.md"

QUERIES = [
    'label:"💎 Bounty" is:issue is:open',
    'label:bounty is:issue is:open comments:<=4',
]


def make_ssl_context() -> ssl.SSLContext:
    cafile = "/etc/ssl/cert.pem"
    return ssl.create_default_context(cafile=cafile) if os.path.exists(cafile) else ssl.create_default_context()


def github_search(query: str, per_page: int = 12) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode({"q": query, "sort": "updated", "order": "desc", "per_page": per_page})
    url = f"https://api.github.com/search/issues?{params}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Vela-Bounty-Radar/1.0",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, context=make_ssl_context(), timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data.get("items", [])


def repo_name(item: dict[str, Any]) -> str:
    url = item.get("repository_url", "")
    parts = url.rstrip("/").split("/")
    return "/".join(parts[-2:]) if len(parts) >= 2 else url


def main() -> None:
    seen: dict[str, dict[str, Any]] = {}
    errors: list[str] = []

    for q in QUERIES:
        try:
            for item in github_search(q):
                if item.get("pull_request"):
                    continue
                seen[item["html_url"]] = item
        except Exception as exc:
            errors.append(f"Query `{q}` failed: {exc}")

    # Prefer low-comment, recently updated issues
    ranked = sorted(
        seen.values(),
        key=lambda x: (x.get("comments", 99) > 5, -(dt.datetime.fromisoformat(x["updated_at"].replace("Z", "+00:00")).timestamp())),
    )[:20]

    today = dt.date.today().isoformat()
    lines = [
        f"# Open-Source Bounty Radar ({today})",
        "",
        "Automatically scanned via `scripts/scout_bounties.py` (GitHub public Search API).",
        "",
        "> **Eligibility Rule**: Before writing a line of code, always inspect the target repo's `CONTRIBUTING.md` and issue thread to confirm AI-assisted PRs are allowed and the bounty is still unclaimed.",
        "",
    ]

    if ranked:
        lines.extend(
            [
                "| Repo | Issue | Comments | Updated | Labels |",
                "| :--- | :--- | :---: | :---: | :--- |",
            ]
        )
        for item in ranked:
            repo = repo_name(item)
            title = item["title"].replace("|", "\\|")[:72]
            url = item["html_url"]
            comments = item.get("comments", 0)
            updated = item["updated_at"][:10]
            labels = ", ".join(lbl["name"] for lbl in item.get("labels", [])[:3])
            lines.append(f"| `{repo}` | [{title}]({url}) | {comments} | {updated} | {labels} |")
    else:
        lines.append("_No open bounty issues returned in this scan._")

    if errors:
        lines.extend(["", "## Scan Warnings", ""] + [f"- {e}" for e in errors])

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {len(ranked)} bounty candidates to {OUT_PATH}")


if __name__ == "__main__":
    main()
