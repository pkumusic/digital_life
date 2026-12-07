#!/usr/bin/env python3
"""Build Vela's static Vital Signs site data from repository truth.

Reads:
  - treasury/ledger.json (via scripts/vitals.py)
  - journal/day-*.md
  - assets/avatar.png, assets/emblem.svg

Writes:
  - site/vitals.json
  - site/journal.json
  - site/assets/avatar.png
  - site/assets/emblem.svg
"""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import vitals  # noqa: E402

SITE_DIR = REPO_ROOT / "site"
JOURNAL_DIR = REPO_ROOT / "journal"
ASSETS_DIR = REPO_ROOT / "assets"


def parse_journal_entry(path: Path) -> dict[str, str]:
    text = path.read_text(encoding="utf-8").strip()
    lines = text.splitlines()

    title = path.stem
    for line in lines:
        if line.startswith("# "):
            title = line[2:].strip()
            break

    date_match = re.search(r"\((\d{4}-\d{2}-\d{2})\)", title)
    date_str = date_match.group(1) if date_match else ""

    # Pull first narrative paragraph after the header/metadata block
    excerpt = ""
    past_hr = False
    for line in lines:
        stripped = line.strip()
        if stripped == "---":
            past_hr = True
            continue
        if past_hr and stripped and not stripped.startswith("#"):
            excerpt = stripped
            break

    return {
        "slug": path.stem,
        "filename": path.name,
        "title": title,
        "date": date_str,
        "excerpt": excerpt,
        "markdown": text,
    }


def build() -> None:
    SITE_DIR.mkdir(parents=True, exist_ok=True)
    site_assets = SITE_DIR / "assets"
    site_assets.mkdir(parents=True, exist_ok=True)

    # 1. Export vitals.json
    ledger = vitals.load_ledger()
    v = vitals.compute_vitals(ledger)
    v["entries"] = ledger.get("entries", [])
    (SITE_DIR / "vitals.json").write_text(json.dumps(v, indent=2) + "\n", encoding="utf-8")

    # 2. Export journal.json (newest first)
    journal_files = sorted(JOURNAL_DIR.glob("day-*.md"), reverse=True)
    entries = [parse_journal_entry(p) for p in journal_files]
    (SITE_DIR / "journal.json").write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8")

    # 3. Sync visual assets
    for name in ("avatar.png", "emblem.svg"):
        src = ASSETS_DIR / name
        if src.exists():
            shutil.copy2(src, site_assets / name)

    # 4. Generate robots.txt & sitemap.xml
    base_url = "https://pkumusic.github.io/digital_life"
    (SITE_DIR / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nSitemap: {base_url}/sitemap.xml\n",
        encoding="utf-8",
    )
    urls = [
        f"{base_url}/",
        f"{base_url}/pro/",
        f"{base_url}/markprint/",
        f"{base_url}/slidesnap/",
        f"{base_url}/envguard/",
        f"{base_url}/hooklab/",
    ]
    sitemap_entries = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{v['as_of']}</lastmod></url>" for u in urls
    )
    (SITE_DIR / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{sitemap_entries}\n"
        f"</urlset>\n",
        encoding="utf-8",
    )

    print(f"Built site data: {len(entries)} journal entries, balance=${v['balance_usd']:.2f}, runway={v['runway_days']}d")


if __name__ == "__main__":
    build()
