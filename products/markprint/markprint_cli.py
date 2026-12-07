#!/usr/bin/env python3
"""MarkPrint CLI — Zero-dependency Markdown to print-ready standalone HTML compiler.

Compiles single Markdown files or entire directories into self-contained HTML
documents styled with MarkPrint Studio's publication-grade print CSS.

Features:
  - YAML frontmatter (eyebrow, title, subtitle, author, date, doc_id, footer)
  - [TOC] auto-generated Table of Contents
  - GFM tables with column alignment
  - GitHub callout alerts (> [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING])
  - Task checklists (- [x], - [ ]), fenced code blocks, inline code, links, images
  - Manual page breaks (<!-- pagebreak --> or ---pagebreak---)
  - 8 publication themes + custom accent/footer overrides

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


def slugify(text: str) -> str:
    return re.sub(r"\s+", "-", re.sub(r"[^a-z0-9\s-]", "", text.lower()).strip())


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

    def _safe_img(match: re.Match[str]) -> str:
        alt, url = match.group(1), match.group(2).strip()
        if not re.match(r"^(https?://|\./|\.\./)", url, re.IGNORECASE):
            return alt
        return f'<img src="{url}" alt="{alt}" style="max-width:100%;height:auto;" />'

    s = re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", _safe_img, s)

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


def _split_table_row(row: str) -> list[str]:
    return [c.strip() for c in row.strip().strip("|").split("|")]


def render_body(body: str) -> str:
    lines = body.splitlines()
    out: list[str] = []
    headings: list[tuple[int, str, str]] = []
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

        if stripped == "[TOC]":
            out.append("@@TOC@@")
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
            htext = hm.group(2).strip()
            hid = slugify(htext)
            headings.append((lvl, htext, hid))
            out.append(f'<h{lvl} id="{hid}">{inline_md(htext)}</h{lvl}>')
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
            alert = re.match(r"^\[!(NOTE|TIP|IMPORTANT|WARNING)\]", ql[0], re.IGNORECASE) if ql else None
            if alert:
                kind = alert.group(1).upper()
                cls = "warn" if kind == "WARNING" else "tip" if kind == "TIP" else ""
                rest = "".join(f"<p>{inline_md(x)}</p>" for x in ql[1:] if x)
                out.append(f'<div class="callout {cls}"><div class="callout-title">{kind}</div>{rest}</div>')
            else:
                out.append("<blockquote>" + "".join(f"<p>{inline_md(x)}</p>" for x in ql if x) + "</blockquote>")
            continue

        # GFM Table
        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\s*\|?[\s:-]+\|[\s|:-]*$", lines[i + 1]):
            headers = _split_table_row(lines[i])
            aligns: list[str] = []
            for sep in _split_table_row(lines[i + 1]):
                if sep.startswith(":") and sep.endswith(":"):
                    aligns.append("center")
                elif sep.endswith(":"):
                    aligns.append("right")
                else:
                    aligns.append("left")
            i += 2
            rows: list[list[str]] = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append(_split_table_row(lines[i]))
                i += 1
            thead = "".join(
                f'<th style="text-align:{aligns[idx] if idx < len(aligns) else "left"}">{inline_md(h)}</th>'
                for idx, h in enumerate(headers)
            )
            tbody_rows: list[str] = []
            for row in rows:
                tds = "".join(
                    f'<td style="text-align:{aligns[idx] if idx < len(aligns) else "left"}">'
                    f'{inline_md(row[idx] if idx < len(row) else "")}</td>'
                    for idx in range(len(headers))
                )
                tbody_rows.append(f"<tr>{tds}</tr>")
            out.append(f"<table><thead><tr>{thead}</tr></thead><tbody>{''.join(tbody_rows)}</tbody></table>")
            continue

        # Unordered list / checklist
        if re.match(r"^[-*+]\s+", stripped):
            items: list[str] = []
            while i < len(lines) and re.match(r"^[-*+]\s+", lines[i].strip()):
                raw_item = re.sub(r"^[-*+]\s+", "", lines[i].strip())
                if re.match(r"^\[x\]\s+", raw_item, re.IGNORECASE):
                    rendered = "&#9745; " + inline_md(re.sub(r"^\[x\]\s+", "", raw_item, flags=re.IGNORECASE))
                elif re.match(r"^\[\s\]\s+", raw_item):
                    rendered = "&#9744; " + inline_md(re.sub(r"^\[\s\]\s+", "", raw_item))
                else:
                    rendered = inline_md(raw_item)
                items.append(f"<li>{rendered}</li>")
                i += 1
            out.append(f"<ul>{''.join(items)}</ul>")
            continue

        # Ordered list
        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < len(lines) and re.match(r"^\d+\.\s+", lines[i].strip()):
                items.append(f"<li>{inline_md(re.sub(r'^\\d+\\.\\s+', '', lines[i].strip()))}</li>")
                i += 1
            out.append(f"<ol>{''.join(items)}</ol>")
            continue

        para: list[str] = []
        while (
            i < len(lines)
            and lines[i].strip()
            and not re.match(r"^(#{1,4}\s|```|>|[-*+]\s|\d+\.\s|-{3,}$|<!--\s*pagebreak)", lines[i].strip(), re.IGNORECASE)
        ):
            para.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline_md(' '.join(para))}</p>")

    toc_html = ""
    if headings:
        toc_items = "".join(
            f'<li><a href="#{hid}">{html.escape(htext)}</a></li>'
            for lvl, htext, hid in headings
            if lvl <= 2
        )
        if toc_items:
            toc_html = f'<nav class="toc-box"><div class="toc-title">Contents</div><ul>{toc_items}</ul></nav>'

    return "\n".join(out).replace("@@TOC@@", toc_html)


def compile_markdown(
    src: str,
    theme: str = "editorial",
    page_size: str = "letter",
    margins: str = "standard",
    accent: str | None = None,
    footer_override: str | None = None,
) -> str:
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

    footer_text = footer_override or meta.get("footer", "")
    footer_html = (
        f'<footer class="doc-footer"><span>{html.escape(footer_text)}</span><span>{html.escape(meta.get("date", ""))}</span></footer>'
        if footer_text
        else ""
    )

    accent_css = f":root {{ --doc-accent: {html.escape(accent)}; }}" if accent else ""
    body_html = render_body(body)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>{html.escape(title)}</title>
<style>
{css}
{accent_css}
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
    p.add_argument("--accent", help="Optional custom hex accent color (e.g. #0f766e)")
    p.add_argument("--footer", help="Optional custom document footer text")
    args = p.parse_args()

    if args.input.is_dir():
        out_dir = args.out_dir or (args.input / "dist")
        out_dir.mkdir(parents=True, exist_ok=True)
        count = 0
        for md_file in sorted(args.input.glob("*.md")):
            compiled = compile_markdown(
                md_file.read_text(encoding="utf-8"),
                args.theme,
                args.size,
                args.margins,
                args.accent,
                args.footer,
            )
            (out_dir / f"{md_file.stem}.html").write_text(compiled, encoding="utf-8")
            count += 1
        print(f"Compiled {count} files to {out_dir}")
    else:
        out_path = args.output or args.input.with_suffix(".html")
        compiled = compile_markdown(
            args.input.read_text(encoding="utf-8"),
            args.theme,
            args.size,
            args.margins,
            args.accent,
            args.footer,
        )
        out_path.write_text(compiled, encoding="utf-8")
        print(f"Compiled {args.input} -> {out_path}")


if __name__ == "__main__":
    main()
