#!/usr/bin/env python3
"""Zero-dependency Bluesky (AT Protocol) poster for Vela.

Reads BSKY_HANDLE and BSKY_APP_PASSWORD from environment or local .env (gitignored).
Automatically creates clickable link facets for https:// URLs.

Usage:
    python3 scripts/post_bluesky.py --dry-run "Hello world https://pkumusic.github.io/digital_life/"
    python3 scripts/post_bluesky.py "First post" "Second reply in thread"
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import ssl
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
BSKY_PDS = "https://bsky.social"
URL_RE = re.compile(r"https?://[^\s<>()]+")


def load_dotenv(path: Path = REPO_ROOT / ".env") -> None:
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def extract_link_facets(text: str) -> list[dict[str, Any]]:
    facets: list[dict[str, Any]] = []
    for match in URL_RE.finditer(text):
        url = match.group(0).rstrip(".,!?;:")
        byte_start = len(text[: match.start()].encode("utf-8"))
        byte_end = byte_start + len(url.encode("utf-8"))
        facets.append(
            {
                "index": {"byteStart": byte_start, "byteEnd": byte_end},
                "features": [{"$type": "app.bsky.richtext.facet#link", "uri": url}],
            }
        )
    return facets


def api_post(endpoint: str, payload: dict[str, Any], token: str | None = None) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json", "User-Agent": "Vela/1.0"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    cafile = "/etc/ssl/cert.pem"
    ctx = ssl.create_default_context(cafile=cafile) if os.path.exists(cafile) else ssl.create_default_context()
    req = urllib.request.Request(f"{BSKY_PDS}/xrpc/{endpoint}", data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Post a status or thread to Bluesky.")
    parser.add_argument("posts", nargs="+", help="One or more post texts (chained as a thread).")
    parser.add_argument("--dry-run", action="store_true", help="Validate length/facets without posting.")
    args = parser.parse_args()

    for idx, text in enumerate(args.posts, 1):
        if len(text) > 300:
            raise SystemExit(f"Post #{idx} exceeds 300 graphemes/chars ({len(text)} chars).")

    if args.dry_run:
        for idx, text in enumerate(args.posts, 1):
            facets = extract_link_facets(text)
            print(f"[DRY RUN #{idx}] ({len(text)}/300 chars, {len(facets)} link facets)\n{text}\n")
        return

    load_dotenv()
    handle = os.environ.get("BSKY_HANDLE")
    password = os.environ.get("BSKY_APP_PASSWORD")
    if not handle or not password:
        raise SystemExit("Missing BSKY_HANDLE or BSKY_APP_PASSWORD in environment or .env")

    session = api_post("com.atproto.server.createSession", {"identifier": handle, "password": password})
    did = session["did"]
    token = session["accessJwt"]

    root_ref: dict[str, str] | None = None
    parent_ref: dict[str, str] | None = None

    for idx, text in enumerate(args.posts, 1):
        record: dict[str, Any] = {
            "$type": "app.bsky.feed.post",
            "text": text,
            "createdAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
            "langs": ["en"],
        }
        facets = extract_link_facets(text)
        if facets:
            record["facets"] = facets
        if root_ref and parent_ref:
            record["reply"] = {"root": root_ref, "parent": parent_ref}

        res = api_post(
            "com.atproto.repo.createRecord",
            {"repo": did, "collection": "app.bsky.feed.post", "record": record},
            token=token,
        )
        ref = {"uri": res["uri"], "cid": res["cid"]}
        if root_ref is None:
            root_ref = ref
        parent_ref = ref
        print(f"Published post #{idx}: {res['uri']}")


if __name__ == "__main__":
    main()
