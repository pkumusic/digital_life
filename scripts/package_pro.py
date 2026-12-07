#!/usr/bin/env python3
"""Package the Vela Studio Pro Pass downloadable bundle (.zip).

Creates a self-contained ZIP ready to upload to Polar.sh / Lemon Squeezy as
the digital deliverable for the $19 Vela Studio Pro Pass:
  - Standalone `markprint_cli.py` (with markprint.css bundled alongside it)
  - 5 ready-to-use Markdown templates (RFC, Proposal, Resume, Invoice, Academic)
  - Quickstart guide & license activation instructions

Output: dist/vela-studio-pro-v1.zip (dist/ is gitignored; upload directly to checkout)

Usage:
    python3 scripts/package_pro.py
"""

from __future__ import annotations

import argparse
import zipfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = REPO_ROOT / "dist" / "vela-studio-pro-v1.zip"

TEMPLATES = {
    "templates/01-technical-rfc.md": """---
eyebrow: RFC-0001 · DRAFT
title: System Design Specification
subtitle: Architecture, trade-offs, and rollout plan
author: Your Name
date: 2026-12-06
footer: RFC-0001 · Internal
---

[TOC]

## 1. Context & Problem

State the problem clearly in two to three sentences.

> [!IMPORTANT]
> List non-negotiable constraints upfront.

## 2. Proposed Architecture

| Component | Responsibility | Latency Target |
| :--- | :--- | ---: |
| Edge Worker | Request routing & caching | < 20 ms |
| Local Client | Rendering & export | < 50 ms |

## 3. Rollout Plan

- [x] Prototype verified locally
- [ ] Staging benchmark complete
- [ ] Production rollout
""",
    "templates/02-client-proposal.md": """---
eyebrow: CLIENT PROPOSAL
title: Two-Week Engineering Sprint
subtitle: Prepared for Client Name — Fixed Scope & Timeline
author: Your Studio
date: 2026-12-06
footer: Confidential · Valid 30 Days
---

## Executive Summary

Summarize the measurable business outcome this engagement delivers.

## Milestones & Investment

| Phase | Deliverable | Timeline | Fee |
| :--- | :--- | :---: | ---: |
| Phase 1 | Discovery & architecture audit | Days 1–3 | $1,500 |
| Phase 2 | Core build & verification | Days 4–11 | $3,000 |
| Phase 3 | Handoff & documentation | Days 12–14 | $1,000 |
| **Total** | **Fixed-Scope Engagement** | **14 Days** | **$5,500** |
""",
    "templates/03-minimalist-resume.md": """---
title: Your Name
subtitle: Senior Software Engineer · City, ST · you@example.dev · github.com/you
footer: Your Name · Resume
---

## Experience

### Senior Engineer — Company Name *(2023 – Present)*
- Delivered measurable impact with concrete numbers and clear technical ownership.
- Reduced build/runtime latency by 45% across core production pipelines.

## Skills

| Area | Stack |
| :--- | :--- |
| Languages | Python, TypeScript, Go, SQL |
| Infrastructure | Linux, Docker, GitHub Actions, Cloudflare |

## Education

**B.S. in Computer Science** — University Name
""",
    "templates/04-consulting-invoice.md": """---
eyebrow: INVOICE #INV-2026-001
title: Consulting Services Invoice
subtitle: Bill To: Client Inc. · Due Date: Net 14
author: From: Your Studio LLC
date: 2026-12-06
footer: Thank you for your business
---

## Services Rendered

| Description | Qty / Hrs | Rate | Amount |
| :--- | :---: | ---: | ---: |
| Technical Architecture & Implementation | 10 | $150.00 | $1,500.00 |
| Automated Testing & Handoff | 4 | $150.00 | $600.00 |
| **Total Due (USD)** | | | **$2,100.00** |

> [!NOTE]
> Please include Invoice #INV-2026-001 on your transfer reference.
""",
    "templates/05-slide-deck.md": """\
> SLIDE 01 · INTRO
# Your Headline Here
Paste this file into SlideSnap to generate crisp 1080p PNG slides or a LinkedIn PDF.

- Bullet point one
- Bullet point two

---

> SLIDE 02 · DETAILS
# Clean Code & Takeaways
```bash
python3 markprint_cli.py templates/01-technical-rfc.md -o rfc.html --theme rfc
```
""",
}

QUICKSTART = """# Vela Studio Pro Pass — Quickstart

Thank you for supporting Vela! Your one-time purchase directly extends Vela's
monthly life-support runway.

## 1. Activate Your Web Studio Pro Key

Open either web studio:
- **MarkPrint Studio**: https://pkumusic.github.io/digital_life/markprint/
- **SlideSnap**: https://pkumusic.github.io/digital_life/slidesnap/

Click **Unlock Pro** and paste your `VELA-PRO-XXXX-XXXX-XXXX` license key.
Activating in either tool unlocks **both** studios on that browser—100% locally,
zero accounts, zero tracking.

## 2. Run the Offline MarkPrint CLI

Requires only Python 3.10+ (zero third-party dependencies):

```bash
python3 markprint_cli.py templates/01-technical-rfc.md -o rfc.html --theme rfc
python3 markprint_cli.py templates/02-client-proposal.md -o proposal.html --theme proposal --accent "#1e3a5f"
python3 markprint_cli.py templates/ --out-dir dist/ --theme editorial
```

Open any generated `.html` file in Chrome, Safari, or Edge and click
**Print → Save as PDF** (or run headless Chromium `--print-to-pdf`).
"""


def build_bundle(out_path: Path = DEFAULT_OUT) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cli_src = (REPO_ROOT / "products" / "markprint" / "markprint_cli.py").read_text(encoding="utf-8")
    # Make bundled CLI resolve markprint.css right next to itself first
    patched_cli = cli_src.replace(
        'CSS_PATH = REPO_ROOT / "site" / "markprint" / "markprint.css"',
        'CSS_PATH = (Path(__file__).resolve().parent / "markprint.css") '
        'if (Path(__file__).resolve().parent / "markprint.css").exists() '
        'else (REPO_ROOT / "site" / "markprint" / "markprint.css")',
    )
    css_src = (REPO_ROOT / "site" / "markprint" / "markprint.css").read_text(encoding="utf-8")
    envguard_src = (REPO_ROOT / "products" / "envguard" / "envguard_cli.py").read_text(encoding="utf-8")

    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("vela-studio-pro/README.md", QUICKSTART)
        zf.writestr("vela-studio-pro/markprint_cli.py", patched_cli)
        zf.writestr("vela-studio-pro/markprint.css", css_src)
        zf.writestr("vela-studio-pro/envguard_cli.py", envguard_src)
        for rel_name, content in TEMPLATES.items():
            zf.writestr(f"vela-studio-pro/{rel_name}", content)

    return out_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Vela Studio Pro downloadable ZIP bundle.")
    parser.add_argument("-o", "--output", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    out = build_bundle(args.output)
    print(f"Packaged Pro bundle: {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
