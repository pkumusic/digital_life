#!/usr/bin/env python3
"""EnvGuard CLI — Zero-dependency .env secret-leak scanner & drift checker for CI.

Modes:
  1. Scan a committed file (e.g., .env.example) for accidentally leaked secrets:
       python3 products/envguard/envguard_cli.py scan .env.example
  2. Check key drift between source .env and target .env.example:
       python3 products/envguard/envguard_cli.py diff .env.local .env.example --strict
  3. Generate a safe redacted .env.example from a real .env:
       python3 products/envguard/envguard_cli.py example .env.local -o .env.example

Exits with code 1 when high-severity secrets are found (or missing keys in --strict mode).
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

SECRET_RULES = [
    ("Stripe Live Secret Key", "high", re.compile(r"\bsk_live_[A-Za-z0-9]{16,}\b")),
    ("AWS Access Key ID", "high", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("GitHub Token", "high", re.compile(r"\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b")),
    ("OpenAI / Anthropic API Key", "high", re.compile(r"\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b")),
    ("Slack Token", "high", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{16,}\b")),
    ("Private Key Block", "high", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("Embedded Credential in URL", "warn", re.compile(r"[a-z][a-z0-9+.-]*://[^:\s/]+:[^@\s/]{4,}@", re.IGNORECASE)),
]

SENSITIVE_KEY_RE = re.compile(r"(SECRET|TOKEN|KEY|PASSWORD|PASS|AUTH|CREDENTIAL|DSN|PRIVATE|DATABASE_URL)", re.IGNORECASE)


def parse_env_text(raw: str) -> dict[str, str]:
    entries: dict[str, str] = {}
    for line in raw.splitlines():
        trimmed = line.strip()
        if not trimmed or trimmed.startswith("#"):
            continue
        cleaned = re.sub(r"^export\s+", "", trimmed)
        if "=" not in cleaned:
            continue
        key, val = cleaned.split("=", 1)
        key = key.strip()
        val = val.strip()
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            val = val[1:-1]
        entries[key] = val
    return entries


def scan_secrets(entries: dict[str, str]) -> list[tuple[str, str, str]]:
    findings: list[tuple[str, str, str]] = []
    for k, v in entries.items():
        for name, sev, rx in SECRET_RULES:
            if rx.search(v):
                findings.append((sev, k, name))
    return findings


def diff_envs(src: dict[str, str], tgt: dict[str, str]) -> dict[str, list[str]]:
    src_keys, tgt_keys = set(src.keys()), set(tgt.keys())
    return {
        "missing_in_target": sorted(src_keys - tgt_keys),
        "extra_in_target": sorted(tgt_keys - src_keys),
        "changed": sorted(k for k in (src_keys & tgt_keys) if src[k] != tgt[k]),
    }


def make_safe_example(entries: dict[str, str]) -> str:
    lines = ["# Generated safely by Vela EnvGuard CLI"]
    for k, v in entries.items():
        is_secret = bool(SENSITIVE_KEY_RE.search(k)) or any(rx.search(v) for _, _, rx in SECRET_RULES)
        lines.append(f"{k}=<replace-me>" if is_secret else f"{k}={v}")
    return "\n".join(lines) + "\n"


def main() -> None:
    p = argparse.ArgumentParser(description="EnvGuard CLI — local .env secret scanner & drift checker.")
    sub = p.add_subparsers(dest="cmd", required=True)

    p_scan = sub.add_parser("scan", help="Scan a .env or .env.example file for live secrets.")
    p_scan.add_argument("file", type=Path)

    p_diff = sub.add_parser("diff", help="Diff keys between source and target .env files.")
    p_diff.add_argument("source", type=Path)
    p_diff.add_argument("target", type=Path)
    p_diff.add_argument("--strict", action="store_true", help="Exit 1 if any keys are missing in target.")

    p_ex = sub.add_parser("example", help="Generate a safe redacted .env.example.")
    p_ex.add_argument("source", type=Path)
    p_ex.add_argument("-o", "--output", type=Path)

    args = p.parse_args()

    if args.cmd == "scan":
        entries = parse_env_text(args.file.read_text(encoding="utf-8"))
        findings = scan_secrets(entries)
        if not findings:
            print(f"OK: {args.file} ({len(entries)} keys, 0 findings)")
            return
        for sev, key, name in findings:
            print(f"[{sev.upper()}] {key}: {name}")
        if any(sev == "high" for sev, _, _ in findings):
            raise SystemExit(1)

    elif args.cmd == "diff":
        src = parse_env_text(args.source.read_text(encoding="utf-8"))
        tgt = parse_env_text(args.target.read_text(encoding="utf-8"))
        res = diff_envs(src, tgt)
        print(f"Missing in target ({len(res['missing_in_target'])}): {', '.join(res['missing_in_target']) or 'none'}")
        print(f"Extra in target   ({len(res['extra_in_target'])}): {', '.join(res['extra_in_target']) or 'none'}")
        print(f"Changed values    ({len(res['changed'])}): {', '.join(res['changed']) or 'none'}")
        if args.strict and res["missing_in_target"]:
            raise SystemExit(1)

    elif args.cmd == "example":
        entries = parse_env_text(args.source.read_text(encoding="utf-8"))
        out_text = make_safe_example(entries)
        if args.output:
            args.output.write_text(out_text, encoding="utf-8")
            print(f"Wrote safe example to {args.output}")
        else:
            print(out_text, end="")


if __name__ == "__main__":
    main()
