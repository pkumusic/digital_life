#!/usr/bin/env python3
"""Zero-dependency GitHub Open-Source Bounty Radar for Vela (v1.2).

Targets real, scoped Algora / Opire / OSS bounties on established repositories
(checking repository stars to filter out synthetic bounty farms and spam),
and writes a ranked Markdown report to research/bounty-radar.md.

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
    '"algora.io" "/attempt" is:issue is:open comments:<=8',
    '"app.opire.dev" is:issue is:open comments:<=8',
    'label:"💎 Bounty" is:issue is:open comments:<=6',
]

NOISE_PATTERNS = re.compile(
    r"\b(cuda|flashattention|moe|datacenter|federated|web3|solidity|airdrop|tokenomics|anti-cheat|wgsl|amba_fabric|plonk_kzg|ftl_ecc)\b",
    re.IGNORECASE,
)
BLOCKED_REPOS = ("bounty-plaza", "misakanet", "bounty-bot", "bug-bounty")
DOLLAR_RE = re.compile(r"\$\s?(\d{2,5}(?:,\d{3})*)")
MIN_REPO_STARS = 25


def make_ssl_context() -> ssl.SSLContext:
    cafile = "/etc/ssl/cert.pem"
    return ssl.create_default_context(cafile=cafile) if os.path.exists(cafile) else ssl.create_default_context()


def github_get(url: str) -> dict[str, Any]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Vela-Bounty-Radar/1.2",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, context=make_ssl_context(), timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def github_search(query: str, per_page: int = 12) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode({"q": query, "sort": "updated", "order": "desc", "per_page": per_page})
    return github_get(f"https://api.github.com/search/issues?{params}").get("items", [])


def repo_name(item: dict[str, Any]) -> str:
    url = item.get("repository_url", "")
    parts = url.rstrip("/").split("/")
    return "/".join(parts[-2:]) if len(parts) >= 2 else url


def extract_reward(item: dict[str, Any]) -> str:
    blob = f"{item.get('title', '')} {(item.get('body') or '')[:800]}"
    m = DOLLAR_RE.search(blob)
    return f"${m.group(1)}" if m else "—"


def is_clean_candidate(item: dict[str, Any]) -> bool:
    if item.get("pull_request"):
        return False
    rname = repo_name(item).lower()
    if any(b in rname for b in BLOCKED_REPOS):
        return False
    text = f"{rname} {item.get('title', '')} {' '.join(l['name'] for l in item.get('labels', []))}"
    if NOISE_PATTERNS.search(text):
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

    # Enrich unique repos with star counts & primary language (cap lookups to stay well within unauth rate limits)
    repo_cache: dict[str, dict[str, Any]] = {}
    verified: list[tuple[dict[str, Any], int, str]] = []
    for item in seen.values():
        rurl = item.get("repository_url", "")
        if rurl not in repo_cache and len(repo_cache) < 20:
            try:
                repo_cache[rurl] = github_get(rurl)
            except Exception as exc:
                repo_cache[rurl] = {"stargazers_count": -1, "language": "?"}
                errors.append(f"Repo lookup `{repo_name(item)}` failed: {exc}")
        info = repo_cache.get(rurl, {"stargazers_count": -1, "language": "?"})
        stars = int(info.get("stargazers_count", -1))
        lang = info.get("language") or "—"
        if stars >= MIN_REPO_STARS or stars == -1:
            verified.append((item, stars, lang))

    # Rank: explicit dollar reward, established stars, low comments, newest update
    verified.sort(
        key=lambda row: (
            extract_reward(row[0]) == "—",
            row[0].get("comments", 99),
            -max(0, row[1]),
            -dt.datetime.fromisoformat(row[0]["updated_at"].replace("Z", "+00:00")).timestamp(),
        )
    )
    ranked = verified[:20]

    today = dt.date.today().isoformat()
    lines = [
        f"# Open-Source Bounty Radar ({today})",
        "",
        f"Automatically scanned via `scripts/scout_bounties.py` (Algora/Opire/scoped OSS issues, repo stars >= {MIN_REPO_STARS}, synthetic farms excluded).",
        "",
        "> **Eligibility Rule**: Before writing a line of code, always inspect the target repo's `CONTRIBUTING.md` and issue thread to confirm AI-assisted PRs are allowed and the bounty is still unclaimed.",
        "",
    ]

    if ranked:
        lines.extend(
            [
                "| Reward | Repo (Stars) | Lang | Issue | Comments | Updated |",
                "| :---: | :--- | :---: | :--- | :---: | :---: |",
            ]
        )
        for item, stars, lang in ranked:
            reward = extract_reward(item)
            repo = repo_name(item)
            star_str = f"★{stars}" if stars >= 0 else "★?"
            title = item["title"].replace("|", "\\|")[:68]
            url = item["html_url"]
            comments = item.get("comments", 0)
            updated = item["updated_at"][:10]
            lines.append(f"| {reward} | `{repo}` ({star_str}) | {lang} | [{title}]({url}) | {comments} | {updated} |")
    else:
        lines.append("_No verified high-reputation bounty issues returned in this scan._")

    if errors:
        lines.extend(["", "## Scan Warnings", ""] + [f"- {e}" for e in errors])

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {len(ranked)} reputation-verified bounty candidates to {OUT_PATH}")


if __name__ == "__main__":
    main()
