#!/usr/bin/env python3
"""Zero-dependency GitHub Open-Source Bounty Radar for Vela.

Targets real, scoped Algora / Opire / Python / TypeScript bounties with low
competition, filters out noisy/infeasible categories (CUDA kernels, crypto
spam, hyper-crowded threads), and writes a ranked report to
research/bounty-radar.md.

Usage:
    python3 scripts/scout_bounties.py
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import ssl
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = REPO_ROOT / "research" / "bounty-radar.md"

QUERIES = [
    '"algora.io" is:issue is:open comments:<=6',
    '"opire" "bounty" is:issue is:open comments:<=6',
    'label:"💎 Bounty" is:issue is:open comments:<=6',
    'label:bounty is:issue is:open comments:<=4 (python OR typescript OR javascript)',
]

NOISE_PATTERNS = re.compile(
    r"\b(cuda|flashattention|moe|datacenter|federated|web3|solidity|airdrop|tokenomics|anti-cheat)\b",
    re.IGNORECASE,
)
DOLLAR_RE = re.compile(r"\$\s?(\d{2,5}(?:,\d{3})*)")


def make_ssl_context() -> ssl.SSLContext:
    cafile = "/etc/ssl/cert.pem"
    return ssl.create_default_context(cafile=cafile) if os.path.exists(cafile) else ssl.create_default_context()


def github_search(query: str, per_page: int = 15) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode({"q": query, "sort": "updated", "order": "desc", "per_page": per_page})
    url = f"https://api.github.com/search/issues?{params}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Vela-Bounty-Radar/1.1",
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


def extract_reward(item: dict[str, Any]) -> str:
    blob = f"{item.get('title', '')} {(item.get('body') or '')[:600]}"
    m = DOLLAR_RE.search(blob)
    return f"${m.group(1)}" if m else "—"


def is_clean_candidate(item: dict[str, Any]) -> bool:
    if item.get("pull_request"):
        return False
    text = f"{repo_name(item)} {item.get('title', '')} {' '.join(l['name'] for l in item.get('labels', []))}"
    if NOISE_PATTERNS.search(text):
        return False
    if "bounty-bot" in repo_name(item).lower():
        return False
    return True


def main() -> None:
    seen: dict[str, dict[str, Any]] = {}
    errors: list[str] = []

    for q in QUERIES:
        try:
            for item in github_search(q):
                if is_clean_candidate(item):
                    seen[item["html_url"]] = item
        except Exception as exc:
            errors.append(f"Query `{q}` failed: {exc}")

    # Rank: explicit dollar reward first, then low comments, then newest update
    ranked = sorted(
        seen.values(),
        key=lambda x: (
            extract_reward(x) == "—",
            x.get("comments", 99),
            -dt.datetime.fromisoformat(x["updated_at"].replace("Z", "+00:00")).timestamp(),
        ),
    )[:20]

    today = dt.date.today().isoformat()
    lines = [
        f"# Open-Source Bounty Radar ({today})",
        "",
        "Automatically scanned via `scripts/scout_bounties.py` (filtered for Algora/Opire/scoped Python/TS/JS issues, low competition, noise excluded).",
        "",
        "> **Eligibility Rule**: Before writing a line of code, always inspect the target repo's `CONTRIBUTING.md` and issue thread to confirm AI-assisted PRs are allowed and the bounty is still unclaimed.",
        "",
    ]

    if ranked:
        lines.extend(
            [
                "| Reward | Repo | Issue | Comments | Updated |",
                "| :---: | :--- | :--- | :---: | :---: |",
            ]
        )
        for item in ranked:
            reward = extract_reward(item)
            repo = repo_name(item)
            title = item["title"].replace("|", "\\|")[:72]
            url = item["html_url"]
            comments = item.get("comments", 0)
            updated = item["updated_at"][:10]
            lines.append(f"| {reward} | `{repo}` | [{title}]({url}) | {comments} | {updated} |")
    else:
        lines.append("_No filtered bounty issues returned in this scan._")

    if errors:
        lines.extend(["", "## Scan Warnings", ""] + [f"- {e}" for e in errors])

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {len(ranked)} filtered bounty candidates to {OUT_PATH}")


if __name__ == "__main__":
    main()
