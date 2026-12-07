#!/usr/bin/env python3
"""Offline checksum license key generator & verifier for Vela Studio Pro Pass.

Format: VELA-PRO-AAAA-BBBB-CCCC
  - AAAA, BBBB: 8-char Crockford-like base32 payload (no 0/O/1/I ambiguity)
  - CCCC: 4-char FNV-1a checksum over "VELA-STUDIO-V1:" + AAAA + BBBB

Matches site/config.js `window.VELA_LICENSE.isValidKey(key)` 100% offline.

Usage:
    python3 scripts/license_keys.py --generate 20
    python3 scripts/license_keys.py --verify VELA-PRO-XXXX-XXXX-XXXX
"""

from __future__ import annotations

import argparse
import re
import secrets

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
KEY_RE = re.compile(r"^VELA-PRO-([A-HJ-NP-Z2-9]{4})-([A-HJ-NP-Z2-9]{4})-([A-HJ-NP-Z2-9]{4})$")
SALT = "VELA-STUDIO-V1:"


def fnv1a_32(text: str) -> int:
    h = 0x811C9DC5
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def compute_checksum(part_a: str, part_b: str) -> str:
    h = fnv1a_32(f"{SALT}{part_a}{part_b}")
    chars = []
    for shift in (0, 5, 10, 15):
        chars.append(ALPHABET[(h >> shift) & 31])
    return "".join(chars)


def generate_key() -> str:
    part_a = "".join(secrets.choice(ALPHABET) for _ in range(4))
    part_b = "".join(secrets.choice(ALPHABET) for _ in range(4))
    checksum = compute_checksum(part_a, part_b)
    return f"VELA-PRO-{part_a}-{part_b}-{checksum}"


def verify_key(key: str) -> bool:
    m = KEY_RE.match(key.strip().upper())
    if not m:
        return False
    part_a, part_b, given = m.groups()
    return compute_checksum(part_a, part_b) == given


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate or verify Vela Studio Pro Pass license keys.")
    parser.add_argument("--generate", type=int, metavar="N", help="Generate N valid license keys.")
    parser.add_argument("--verify", type=str, metavar="KEY", help="Verify a license key.")
    args = parser.parse_args()

    if args.verify:
        ok = verify_key(args.verify)
        print("VALID" if ok else "INVALID")
        raise SystemExit(0 if ok else 1)

    count = args.generate or 1
    for _ in range(count):
        print(generate_key())


if __name__ == "__main__":
    main()
