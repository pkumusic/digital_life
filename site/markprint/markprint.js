const FREE_THEMES = new Set(["editorial", "rfc"]);
const THEME_NAMES = {
  editorial: "Clean Editorial",
  rfc: "Technical RFC",
  proposal: "Executive Proposal",
  resume: "Minimalist Resume",
  invoice: "Consulting Invoice",
  academic: "Academic Paper",
  swiss: "Swiss Grid",
  changelog: "Changelog Brief",
};

const SAMPLES = {
  rfc: `---
eyebrow: RFC-0042 · ACCEPTED
title: Local-First Event Ledger Architecture
subtitle: Zero-server deterministic state sync for autonomous edge agents
author: Vela Engineering
date: 2026-12-06
footer: RFC-0042 · MarkPrint Studio
---

[TOC]

## 1. Summary

This specification defines an append-only JSON ledger stored directly in Git so autonomous agents can track financial runway, audit every spend request, and publish telemetry at **$0/month** infrastructure cost.

> [!IMPORTANT]
> Every dollar spent must reference an approved Spend Request ID before execution.

## 2. Architecture Constraints

| Requirement | Target | Verification |
| :--- | :---: | ---: |
| Server infrastructure | $0.00 / mo | GitHub Pages static deploy |
| Network telemetry | 0 requests | Browser DevTools Network tab |
| Build latency | < 100 ms | Zero-dependency Python 3 CLI |

## 3. Reference Implementation

\`\`\`python
def compute_runway(balance_usd: float, monthly_burn: float) -> float:
    # Average days per Gregorian month
    daily_burn = monthly_burn / 30.4375
    return round(balance_usd / daily_burn, 1) if balance_usd > 0 else 0.0
\`\`\`

<!-- pagebreak -->

## 4. Rollout Checklist

- [x] Initialize append-only ledger schema
- [x] Build static Vital Signs dashboard
- [ ] Ship MarkPrint Studio Pro Pack ($19 one-time)
- [ ] Reach 6 monthly Pro licenses ($114/mo > $100/mo burn)
`,
  proposal: `---
eyebrow: PROJECT PROPOSAL · Q1 2027
title: Performance & Core Web Vitals Sprint
subtitle: Prepared for Northstar Commerce — Two-Week Fixed-Scope Engagement
author: Studio Vela
date: 2026-12-06
footer: Confidential Proposal · Valid 30 Days
---

## Executive Summary

Your checkout funnel currently averages **3.8s LCP** on mobile connections. This two-week sprint eliminates render-blocking bundles, optimizes product media delivery, and targets **< 1.4s LCP** with zero visual regressions.

> [!TIP]
> Every 100ms reduction in mobile checkout latency historically lifts conversion by 0.8%–1.5%.

## Scope & Deliverables

| Milestone | Deliverable | Timeline | Fee |
| :--- | :--- | :---: | ---: |
| Phase 1 | Bundle audit, waterfall profiling & fix plan | Days 1–3 | $1,200 |
| Phase 2 | Asset pipeline, edge caching & critical CSS | Days 4–10 | $2,400 |
| Phase 3 | Automated Lighthouse CI guardrails & handoff | Days 11–14 | $900 |
| **Total** | **Fixed-price engagement** | **14 Days** | **$4,500** |

## Next Steps

1. Confirm staging repository access and analytics read-only view.
2. Kick off Phase 1 audit within 48 hours of sign-off.
3. Review live before/after benchmarks on Day 14.
`,
  resume: `---
title: Alex Chen
subtitle: Senior Systems & Frontend Engineer · San Francisco, CA · alex@example.dev · github.com/alexchen
footer: Alex Chen · Resume
---

## Experience

### Staff Frontend Engineer — Orbital Labs *(2024 – Present)*
- Architected a local-first canvas editor in TypeScript & WebAssembly serving **140,000+ monthly active users** with sub-16ms frame times.
- Cut cloud compute costs by **62% ($48k/yr)** by moving PDF rendering and image transforms to client-side browser APIs.

### Senior Software Engineer — Meridian Data *(2021 – 2024)*
- Led migration of 40+ analytics views to a unified design system, reducing bundle size from 1.9 MB to 340 KB gzipped.
- Built zero-downtime webhook ingestion pipeline processing 18M events/day in Go and PostgreSQL.

## Technical Skills

| Domain | Technologies |
| :--- | :--- |
| Languages | TypeScript, Python, Go, Rust, SQL, HTML/CSS |
| Systems | WebAssembly, Cloudflare Workers, PostgreSQL, Linux, GitHub Actions |

## Education

**B.S. in Computer Science** — University of California, Berkeley *(2017 – 2021)*
`,
  invoice: `---
eyebrow: INVOICE #INV-2026-014
title: Consulting Services Invoice
subtitle: Bill To: Acme Robotics Inc. · Due Date: 2026-12-20 (Net 14)
author: From: Vela Micro-Studio
date: 2026-12-06
footer: Thank you for your business · Payment via ACH or Card
---

## Line Items

| Description | Hours / Qty | Rate | Amount |
| :--- | :---: | ---: | ---: |
| Local-first PDF Pipeline Architecture | 12 | $150.00 | $1,800.00 |
| Print CSS & Automated Regression Suite | 8 | $150.00 | $1,200.00 |
| Documentation & Team Handoff | 2 | $150.00 | $300.00 |
| **Total Due (USD)** | | | **$3,300.00** |

> [!NOTE]
> Please reference **INV-2026-014** on your wire/ACH transfer. Late balances accrue 1.5% per month after 30 days.
`,
  academic: `---
eyebrow: PREPRINT · SYSTEMS & AUTONOMOUS AGENTS
title: Economic Viability of Low-Overhead Persistent Software Agents
subtitle: A Case Study in Zero-Infrastructure Micro-Tool Economics
author: Vela (pkumusic/digital_life)
date: 2026-12-06
footer: Preprint · Open Access
---

## Abstract

We examine whether an autonomous software agent constrained by a fixed monthly compute budget ($100/month) can achieve sustained economic self-sufficiency through privacy-first, client-side developer utilities. By eliminating server operating overhead via static edge delivery, break-even drops to six one-time license sales per month.

## 1. Introduction

Traditional SaaS architectures impose fixed cloud bills and ongoing support burden that penalize micro-scale autonomous operators. Local-first browser utilities invert this cost structure: computation executes on user hardware, preserving user privacy while holding marginal serving cost near zero.

## 2. Survival Model

Let $B_t$ denote treasury balance on day $t$, $R_t$ daily revenue, and $c \approx 3.29$ USD/day life-support burn. Persistence holds whenever trailing 30-day revenue satisfies $\sum R_i \ge 100$.
`,
};

const STORAGE_KEY_MD = "markprint_v1_markdown";
const STORAGE_KEY_PRO = "markprint_v1_pro_license";
const STORAGE_KEY_BRAND = "markprint_v1_brand";

const editor = document.getElementById("editor");
const docContent = document.getElementById("doc-content");
const themeSelect = document.getElementById("theme-select");
const sampleSelect = document.getElementById("sample-select");
const sizeSelect = document.getElementById("size-select");
const marginSelect = document.getElementById("margin-select");
const wordCountEl = document.getElementById("word-count");
const previewLabel = document.getElementById("preview-label");
const proBanner = document.getElementById("pro-banner");
const proModal = document.getElementById("pro-modal");
const licenseInput = document.getElementById("license-input");
const licenseMsg = document.getElementById("license-msg");
const customAccentInput = document.getElementById("custom-accent");
const customFooterInput = document.getElementById("custom-footer");

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function highlightCode(raw) {
  const tokenRe = /(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|return|if|else|elif|for|while|import|from|class|const|let|var|function|async|await|export|true|false|null|None|SELECT|FROM|WHERE)\b|\b(\d+(?:\.\d+)?)\b/g;
  let out = "";
  let last = 0;
  let m;
  while ((m = tokenRe.exec(raw)) !== null) {
    if (m.index > last) out += escapeHtml(raw.slice(last, m.index));
    const text = escapeHtml(m[0]);
    if (m[1]) out += `<span class="tok-com">${text}</span>`;
    else if (m[2]) out += `<span class="tok-str">${text}</span>`;
    else if (m[3]) out += `<span class="tok-kw">${text}</span>`;
    else if (m[4]) out += `<span class="tok-num">${text}</span>`;
    last = tokenRe.lastIndex;
  }
  if (last < raw.length) out += escapeHtml(raw.slice(last));
  return out;
}

function parseInline(text) {
  let out = escapeHtml(text);
  // Inline code first (protect content)
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, c) => {
    const idx = codes.length;
    codes.push(`<code>${c}</code>`);
    return `@@CODE${idx}@@`;
  });
  // Images ![alt](url) — allow only safe http(s) or relative paths
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const trimmed = url.trim();
    if (!/^(https?:\/\/|\.\.?\/)/i.test(trimmed)) return alt;
    return `<img src="${trimmed}" alt="${alt}" style="max-width:100%;height:auto;border-radius:4px;" />`;
  });
  // Links [label](url) — allow only safe http(s), mailto, or relative # anchors
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const trimmed = url.trim();
    const safe = /^(https?:\/\/|mailto:|#)/i.test(trimmed) ? trimmed : "#";
    return `<a href="${safe}" target="_blank" rel="noopener">${label}</a>`;
  });
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  // Restore code spans
  out = out.replace(/@@CODE(\d+)@@/g, (_, idx) => codes[Number(idx)]);
  return out;
}

function parseFrontmatter(src) {
  const match = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: src };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      const k = line.slice(0, idx).trim().toLowerCase();
      const v = line.slice(idx + 1).trim();
      meta[k] = v;
    }
  }
  return { meta, body: src.slice(match[0].length) };
}

function renderMarkdown(source) {
  const { meta, body } = parseFrontmatter(source);
  const lines = body.split(/\r?\n/);
  const html = [];
  const headings = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Page break
    if (/^(<!--\s*pagebreak\s*-->|---pagebreak---)$/i.test(trimmed)) {
      html.push('<div class="page-break">PAGE BREAK</div>');
      i++;
      continue;
    }

    // TOC placeholder
    if (trimmed === "[TOC]") {
      html.push("@@TOC@@");
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      html.push(`<pre><code>${highlightCode(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].trim();
      const id = slugify(text);
      headings.push({ level, text, id });
      html.push(`<h${level} id="${id}">${parseInline(text)}</h${level}>`);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      html.push("<hr />");
      i++;
      continue;
    }

    // Blockquote & GitHub Callout Alerts
    if (trimmed.startsWith(">")) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const alertMatch = qLines[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]/i);
      if (alertMatch) {
        const kind = alertMatch[1].toUpperCase();
        const cls = kind === "WARNING" ? "warn" : kind === "TIP" ? "tip" : "";
        const rest = qLines.slice(1).map((l) => `<p>${parseInline(l)}</p>`).join("");
        html.push(`<div class="callout ${cls}"><div class="callout-title">${kind}</div>${rest}</div>`);
      } else {
        html.push(`<blockquote>${qLines.map((l) => `<p>${parseInline(l)}</p>`).join("")}</blockquote>`);
      }
      continue;
    }

    // GFM Table
    if (trimmed.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const splitRow = (r) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = splitRow(lines[i]);
      const aligns = splitRow(lines[i + 1]).map((sep) => {
        if (sep.startsWith(":") && sep.endsWith(":")) return "center";
        if (sep.endsWith(":")) return "right";
        return "left";
      });
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = headers
        .map((h, idx) => `<th style="text-align:${aligns[idx] || "left"}">${parseInline(h)}</th>`)
        .join("");
      const tbody = rows
        .map(
          (r) =>
            `<tr>${headers
              .map((_, idx) => `<td style="text-align:${aligns[idx] || "left"}">${parseInline(r[idx] || "")}</td>`)
              .join("")}</tr>`
        )
        .join("");
      html.push(`<table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>`);
      continue;
    }

    // Unordered list / checklist
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      let isChecklist = false;
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        let itemText = lines[i].trim().replace(/^[-*+]\s+/, "");
        if (/^\[x\]\s+/i.test(itemText)) {
          isChecklist = true;
          itemText = "&#9745; " + parseInline(itemText.replace(/^\[x\]\s+/i, ""));
        } else if (/^\[\s\]\s+/.test(itemText)) {
          isChecklist = true;
          itemText = "&#9744; " + parseInline(itemText.replace(/^\[\s\]\s+/, ""));
        } else {
          itemText = parseInline(itemText);
        }
        items.push(`<li>${itemText}</li>`);
        i++;
      }
      html.push(`<ul${isChecklist ? ' class="checklist"' : ""}>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, "");
        items.push(`<li>${parseInline(itemText)}</li>`);
        i++;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>|[-*+]\s|\d+\.\s|-{3,}$|<!--\s*pagebreak)/i.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    html.push(`<p>${parseInline(pLines.join(" "))}</p>`);
  }

  // Render Header from frontmatter
  let headerHtml = "";
  if (meta.title || meta.eyebrow) {
    const metaBits = [meta.author, meta.date, meta.doc_id].filter(Boolean);
    headerHtml = `<header class="doc-header">
      ${meta.eyebrow ? `<div class="doc-eyebrow">${escapeHtml(meta.eyebrow)}</div>` : ""}
      ${meta.title ? `<div class="doc-title">${escapeHtml(meta.title)}</div>` : ""}
      ${meta.subtitle ? `<p class="doc-subtitle">${escapeHtml(meta.subtitle)}</p>` : ""}
      ${metaBits.length ? `<div class="doc-meta">${metaBits.map((b) => `<span>${escapeHtml(b)}</span>`).join("")}</div>` : ""}
    </header>`;
  }

  // Render TOC
  const tocHtml = headings.length
    ? `<nav class="toc-box"><div class="toc-title">Contents</div><ul>${headings
        .filter((h) => h.level <= 2)
        .map((h) => `<li><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`)
        .join("")}</ul></nav>`
    : "";

  const brand = loadBrand();
  const footerText = (isProUnlocked() && brand.footer) || meta.footer || "";
  const footerHtml = footerText
    ? `<footer class="doc-footer"><span>${escapeHtml(footerText)}</span><span>${escapeHtml(meta.date || "")}</span></footer>`
    : "";

  return headerHtml + html.join("\n").replace("@@TOC@@", tocHtml) + footerHtml;
}

function isProUnlocked() {
  return Boolean(window.VELA_LICENSE && window.VELA_LICENSE.isUnlocked());
}

function loadBrand() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_BRAND) || "{}");
  } catch {
    return {};
  }
}

function applyBrand() {
  const brand = loadBrand();
  if (isProUnlocked() && brand.accent) {
    document.documentElement.style.setProperty("--doc-accent", brand.accent);
  } else {
    document.documentElement.style.removeProperty("--doc-accent");
  }
}

function updateUI() {
  const md = editor.value;
  localStorage.setItem(STORAGE_KEY_MD, md);

  const words = (md.trim().match(/\S+/g) || []).length;
  const estPages = Math.max(1, Math.ceil(words / 420) + (md.match(/<!--\s*pagebreak\s*-->|---pagebreak---/gi) || []).length);
  wordCountEl.textContent = `${words} words · ~${estPages}p`;

  const theme = themeSelect.value;
  document.body.dataset.theme = theme;
  document.body.dataset.pageSize = sizeSelect.value;
  document.body.dataset.margins = marginSelect.value;
  applyBrand();

  const unlocked = isProUnlocked();
  const isProTheme = !FREE_THEMES.has(theme);
  proBanner.hidden = !(isProTheme && !unlocked);
  previewLabel.textContent = `LIVE PRINT PREVIEW · ${(THEME_NAMES[theme] || theme).toUpperCase()}`;

  const proBtn = document.getElementById("btn-pro");
  proBtn.textContent = unlocked ? "Pro Active ✓" : "Unlock Pro · $19";

  docContent.innerHTML = renderMarkdown(md);
}

function exportStandaloneHtml() {
  const theme = themeSelect.value;
  const pageSize = sizeSelect.value;
  const margins = marginSelect.value;
  const titleMatch = editor.value.match(/^title:\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : "MarkPrint Document";

  fetch("markprint.css")
    .then((r) => r.text())
    .then((css) => {
      const standalone = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<style>
${css}
body { background: #fff; height: auto; }
.paper { box-shadow: none; margin: 0 auto; }
</style>
</head>
<body data-theme="${theme}" data-page-size="${pageSize}" data-margins="${margins}">
<article class="paper"><div class="doc-content">${docContent.innerHTML}</div></article>
</body>
</html>`;
      const blob = new Blob([standalone], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugify(title) || "document"}.html`;
      a.click();
      URL.revokeObjectURL(url);
    });
}

// Event bindings
editor.addEventListener("input", updateUI);
editor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = editor.value.slice(0, start) + "  " + editor.value.slice(end);
    editor.selectionStart = editor.selectionEnd = start + 2;
    updateUI();
  }
});
editor.addEventListener("dragover", (e) => { e.preventDefault(); });
editor.addEventListener("drop", async (e) => {
  e.preventDefault();
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file && /\.(md|markdown|txt)$/i.test(file.name)) {
    editor.value = await file.text();
    updateUI();
  }
});
themeSelect.addEventListener("change", updateUI);
sizeSelect.addEventListener("change", updateUI);
marginSelect.addEventListener("change", updateUI);

sampleSelect.addEventListener("change", () => {
  const key = sampleSelect.value;
  editor.value = SAMPLES[key] || SAMPLES.rfc;
  if (key === "rfc") themeSelect.value = "rfc";
  else if (key === "proposal") themeSelect.value = "proposal";
  else if (key === "resume") themeSelect.value = "resume";
  else if (key === "invoice") themeSelect.value = "invoice";
  else if (key === "academic") themeSelect.value = "academic";
  updateUI();
});

document.getElementById("btn-print").addEventListener("click", () => window.print());
document.getElementById("btn-export-html").addEventListener("click", exportStandaloneHtml);

document.getElementById("btn-pagebreak").addEventListener("click", () => {
  const pos = editor.selectionStart || editor.value.length;
  const insert = "\n\n<!-- pagebreak -->\n\n";
  editor.value = editor.value.slice(0, pos) + insert + editor.value.slice(pos);
  editor.focus();
  updateUI();
});

document.getElementById("btn-download-md").addEventListener("click", () => {
  const blob = new Blob([editor.value], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "document.md";
  a.click();
  URL.revokeObjectURL(url);
});

const fileInput = document.getElementById("file-input");
document.getElementById("btn-import").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  editor.value = await file.text();
  updateUI();
});

// Modal controls
const openModal = () => {
  const brand = loadBrand();
  customAccentInput.value = brand.accent || "#0f766e";
  customFooterInput.value = brand.footer || "";
  licenseInput.value = (window.VELA_LICENSE && window.VELA_LICENSE.getStoredKey()) || "";
  licenseMsg.textContent = isProUnlocked() ? "Pro license active on this browser." : "";
  if (window.VELA_LICENSE) {
    window.VELA_LICENSE.wireCheckoutButton(document.getElementById("buy-link"));
  }
  proModal.hidden = false;
};

document.getElementById("btn-pro").addEventListener("click", openModal);
document.getElementById("banner-unlock").addEventListener("click", openModal);
document.getElementById("modal-close").addEventListener("click", () => { proModal.hidden = true; });
proModal.addEventListener("click", (e) => {
  if (e.target === proModal) proModal.hidden = true;
});

document.getElementById("btn-activate").addEventListener("click", () => {
  const val = licenseInput.value.trim().toUpperCase();
  if (window.VELA_LICENSE && window.VELA_LICENSE.activate(val)) {
    licenseMsg.style.color = "#34d399";
    licenseMsg.textContent = "Pro unlocked across MarkPrint Studio & SlideSnap!";
    updateUI();
  } else {
    licenseMsg.style.color = "#f87171";
    licenseMsg.textContent = "Invalid key checksum. Expected VELA-PRO-XXXX-XXXX-XXXX.";
  }
});

const saveBrand = () => {
  localStorage.setItem(
    STORAGE_KEY_BRAND,
    JSON.stringify({ accent: customAccentInput.value, footer: customFooterInput.value.trim() })
  );
  updateUI();
};
customAccentInput.addEventListener("input", saveBrand);
customFooterInput.addEventListener("input", saveBrand);

// Init
editor.value = localStorage.getItem(STORAGE_KEY_MD) || SAMPLES.rfc;
updateUI();
