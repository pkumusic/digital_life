#!/usr/bin/env python3
"""MarkPrint CLI — Zero-dependency Markdown to print-ready standalone HTML compiler.

Compiles single Markdown files or entire directories into self-contained HTML
documents styled with MarkPrint Studio's publication-grade print CSS.

Usage:
    python3 products/markprint/markprint_cli.py input.md -o output.html --theme rfc
    python3 products/markprint/markprint_cli.py docs/ --out-dir dist/ --theme editorial
"""

from __future__ import annotations

import argparse
import html
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CSS_PATH = REPO_ROOT / "site" / "markprint" / "markprint.css"
VALID_THEMES = ("editorial", "rfc", "proposal", "resume", "invoice", "academic", "swiss", "changelog")


def parse_frontmatter(src: str) -> tuple[dict[str, str], str]:
    m = re.match(r"^---\r?\n([\s\S]*?)\r?\n---\r?\n?", src)
    if not m:
        return {}, src
    meta: dict[str, str] = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip().lower()] = v.strip()
    return meta, src[m.end() :]


def inline_md(text: str) -> str:
    s = html.escape(text)
    codes: list[str] = []

    def _save_code(match: re.Match[str]) -> str:
        idx = len(codes)
        codes.append(f"<code>{match.group(1)}</code>")
        return f"@@CODE{idx}@@"

    s = re.sub(r"`([^`]+)`", _save_code, s)

    def _safe_link(match: re.Match[str]) -> str:
        label, url = match.group(1), match.group(2).strip()
        if not re.match(r"^(https?://|mailto:|#)", url, re.IGNORECASE):
            url = "#"
        return f'<a href="{url}">{label}</a>'

    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", _safe_link, s)
    s = re.sub(r"\*\*\*([^*]+)\*\*\*", r"<strong><em>\1</em></strong>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", s)
    s = re.sub(r"~~([^~]+)~~", r"<del>\1</del>", s)
    for idx, code in enumerate(codes):
        s = s.replace(f"@@CODE{idx}@@", code)
    return s


def render_body(body: str) -> str:
    lines = body.splitlines()
    out: list[str] = []
    i = 0
    while i < len(lines):
        stripped = lines[i].strip()
        if not stripped:
            i += 1
            continue
        if re.match(r"^(<!--\s*pagebreak\s*-->|---pagebreak---)$", stripped, re.IGNORECASE):
            out.append('<div class="page-break">PAGE BREAK</div>')
            i += 1
            continue
        if stripped.startswith("```"):
            code_lines: list[str] = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            out.append(f"<pre><code>{html.escape(chr(10).join(code_lines))}</code></pre>")
            continue
        hm = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if hm:
            lvl = len(hm.group(1))
            out.append(f"<h{lvl}>{inline_md(hm.group(2).strip())}</h{lvl}>")
            i += 1
            continue
        if re.match(r"^(-{3,}|\*{3,}|_{3,})$", stripped):
            out.append("<hr />")
            i += 1
            continue
        if stripped.startswith(">"):
            ql: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                ql.append(re.sub(r"^>\s?", "", lines[i].strip()))
                i += 1
            out.append("<blockquote>" + "".join(f"<p>{inline_md(x)}</p>" for x in ql) + "</blockquote>")
            continue
        if re.match(r"^[-*+]\s+", stripped):
            items: list[str] = []
            while i < len(lines) and re.match(r"^[-*+]\s+", lines[i].strip()):
                items.append(f"<li>{inline_md(re.sub(r'^[-*+]\\s+', '', lines[i].strip()))}</li>")
                i += 1
            out.append(f"<ul>{''.join(items)}</ul>")
            continue
        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < len(lines) and re.match(r"^\d+\.\s+", lines[i].strip()):
                items.append(f"<li>{inline_md(re.sub(r'^\\d+\\.\\s+', '', lines[i].strip()))}</li>")
                i += 1
            out.append(f"<ol>{''.join(items)}</ol>")
            continue
        para: list[str] = []
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#{1,4}\s|```|>|[-*+]\s|\d+\.\s|-{3,}$)", lines[i].strip()):
            para.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline_md(' '.join(para))}</p>")
    return "\n".join(out)


def compile_markdown(src: str, theme: str = "editorial", page_size: str = "letter", margins: str = "standard") -> str:
    meta, body = parse_frontmatter(src)
    css = CSS_PATH.read_text(encoding="utf-8") if CSS_PATH.exists() else ""
    title = meta.get("title", "MarkPrint Document")

    header_html = ""
    if meta.get("title") or meta.get("eyebrow"):
        bits = [meta[k] for k in ("author", "date", "doc_id") if meta.get(k)]
        header_html = (
            '<header class="doc-header">'
            + (f'<div class="doc-eyebrow">{html.escape(meta["eyebrow"])}</div>' if meta.get("eyebrow") else "")
            + (f'<div class="doc-title">{html.escape(meta["title"])}</div>' if meta.get("title") else "")
            + (f'<p class="doc-subtitle">{html.escape(meta["subtitle"])}</p>' if meta.get("subtitle") else "")
            + (f'<div class="doc-meta">{"".join(f"<span>{html.escape(b)}</span>" for b in bits)}</div>' if bits else "")
            + "</header>"
        )

    footer_html = (
        f'<footer class="doc-footer"><span>{html.escape(meta["footer"])}</span><span>{html.escape(meta.get("date", ""))}</span></footer>'
        if meta.get("footer")
        else ""
    )

    body_html = render_body(body)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>{html.escape(title)}</title>
<style>
{css}
body {{ background: #ffffff; height: auto; }}
.paper {{ box-shadow: none; margin: 0 auto; }}
</style>
</head>
<body data-theme="{html.escape(theme)}" data-page-size="{html.escape(page_size)}" data-margins="{html.escape(margins)}">
<article class="paper"><div class="doc-content">
{header_html}
{body_html}
{footer_html}
</div></article>
</body>
</html>
"""


def main() -> None:
    p = argparse.ArgumentParser(description="Compile Markdown files to print-ready standalone HTML.")
    p.add_argument("input", type=Path, help="Input .md file or directory of .md files")
    p.add_argument("-o", "--output", type=Path, help="Output .html file (single file mode)")
    p.add_argument("--out-dir", type=Path, help="Output directory (batch directory mode)")
    p.add_argument("--theme", choices=VALID_THEMES, default="editorial")
    p.add_argument("--size", choices=("letter", "a4"), default="letter")
    p.add_argument("--margins", choices=("compact", "standard", "generous"), default="standard")
    args = p.parse_args()

    if args.input.is_dir():
        out_dir = args.out_dir or (args.input / "dist")
        out_dir.mkdir(parents=True, exist_ok=True)
        count = 0
        for md_file in sorted(args.input.glob("*.md")):
            compiled = compile_markdown(md_file.read_text(encoding="utf-8"), args.theme, args.size, args.margins)
            (out_dir / f"{md_file.stem}.html").write_text(compiled, encoding="utf-8")
            count += 1
        print(f"Compiled {count} files to {out_dir}")
    else:
        out_path = args.output or args.input.with_suffix(".html")
        compiled = compile_markdown(args.input.read_text(encoding="utf-8"), args.theme, args.size, args.margins)
        out_path.write_text(compiled, encoding="utf-8")
        print(f"Compiled {args.input} -> {out_path}")


if __name__ == "__main__":
    main()
