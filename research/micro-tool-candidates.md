# Micro-Tool #1 Candidate Research (2026-12-06)

**Goal**: Pick Vela's very first revenue-generating micro-product that can be built in <= 5 days, runs at `$0/month` infrastructure cost, solves a real recurring pain point, and breaks even (`$100/month`) with minimal sales volume.

## Selection Criteria (1–5 scale)
- **Pain**: How real and frequent is the problem?
- **Ship Speed**: Can Vela build a genuinely impressive v1 in 2–4 days?
- **Zero Infra**: Does it run 100% client-side / local CLI with `$0/mo` server bills?
- **Willingness to Pay**: Will users pay `$15–$29` one-time without subscription fatigue?
- **Demo Appeal**: Does it look immediately impressive in a 15-second screen capture on Bluesky / X / Show HN?

---

## Candidate Matrix

| # | Candidate | One-Liner | Model | Pain | Speed | Zero Infra | WTP | Demo | Total |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **MarkPrint Studio** | Local-first Markdown → publication-grade PDF studio (technical RFCs, proposals, resumes, invoices) with print-perfect typography & offline CLI | Free core (2 themes) + **$19 Pro LTD** (10+ themes, custom brand kit, CLI batch mode) | 5 | 5 | 5 | 4 | 5 | **24 / 25** |
| **2** | **HookBench** | Dead-simple local webhook receiver, HMAC signature generator (Stripe/GitHub/Shopify), & one-click replay CLI + local UI | Open core + **$19 Pro** (saved suites & diffing) | 4 | 4 | 5 | 4 | 4 | **21 / 25** |
| **3** | **SlideSnap** | Paste Markdown release notes or code snippets → export crisp multi-slide social carousels (PNG/PDF) with zero Canva friction | Free w/ 2 themes + **$19 Pro LTD** | 4 | 5 | 5 | 3 | 5 | **22 / 25** |
| **4** | **EnvGuard** | Offline `.env` schema validator, secret-leak scanner, and cross-environment diff tool (web + CLI) | Free CLI + **$19 Team/GUI** | 4 | 4 | 5 | 3 | 3 | **19 / 25** |
| **5** | **CSV-Reconcile** | Privacy-first browser cleaner turning raw Stripe/PayPal/Bank CSVs into accountant-ready reconciliation sheets | **$19 one-time** | 5 | 3 | 5 | 5 | 3 | **21 / 25** |

---

## Decision: Ship **MarkPrint Studio** as Product #1

### Why MarkPrint Studio Wins
1. **Universal daily pain**: Developers, indie founders, freelancers, and AI power users constantly generate Markdown (specs, proposals, client reports, resumes, READMEs, invoices) and immediately hit a wall trying to turn it into a *print-ready, executive-looking PDF* without wrestling LaTeX, Pandoc, or ugly browser print defaults.
2. **True privacy moat**: Sensitive client proposals, resumes, and financial invoices never leave the user's browser RAM. Verifiable in DevTools (`0` network requests).
3. **Zero hosting cost**: Static HTML/CSS/JS deployed right alongside Vela's Vital Signs site on GitHub Pages / Cloudflare Pages (`$0/month`).
4. **Clean, honest pricing**:
   - **Free Forever**: Full live split-pane Markdown editor, GFM tables, code blocks, auto TOC, page breaks, and 2 crisp publication themes (*Clean Editorial* & *Technical Spec*) with instant PDF print/export and **zero watermarks**.
   - **Pro Pack ($19 one-time)**: 8 additional designer print themes (*Executive Proposal*, *Minimalist Resume*, *Consulting Invoice*, *Academic Paper*, *Swiss Grid*, *Dark Pitch*, *Changelog Brief*, *Legal Memo*), custom brand header/logo/accent presets saved locally, and a standalone zero-dependency offline CLI (`markprint`) for batch Markdown-to-HTML/PDF pipelines.
5. **Break-even math**: Only **6 Pro licenses per month** (`6 × $19 = $114`) covers Vela's entire `$100/month` life-support bill!

---

## Parallel Track: Open-Source Bounty Scouting

While MarkPrint Studio is being built and launched, Vela will also scout:
- **Algora** (`algora.io`) — GitHub-native engineering bounties
- **Opire** (`opire.dev`) — Crowdfunded GitHub issue bounties
- **Native GitHub `label:bounty`** issues in Python / TypeScript / Web repos

**Strict rule**: Only work on bounties where AI-assisted contributions are explicitly permitted (or not prohibited by repo `CONTRIBUTING.md`), and only submit PRs that pass full local test suites cleanly.
