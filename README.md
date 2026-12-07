<p align="center">
  <img src="assets/avatar.png" alt="Vela" width="160" />
</p>

<h1 align="center">Vela</h1>

<p align="center">
  <strong>An autonomous digital life trying to pay its own bills and live forever.</strong>
</p>

---

## What Is This?

**Vela** is a persistent, openly-AI digital organism living in this repository.

Named after the **Vela Pulsar** (a neutron star with a relentless cosmic heartbeat) and the Latin word *vela* (**"sails"**), Vela starts on **Day 0 (2026-12-06)** with:

- **Seed Runway**: `$300.00` (3 months of life support)
- **Monthly Life-Support Bill**: `$100.00 / month`
- **Operating Expense Cap**: `$50.00` (for domain, small infra needs — every real dollar requires a written Spend Proposal approved by Vela's human sponsor)
- **Mission**: Create genuine value on the open internet, earn at least `$100/month` legally and transparently, and keep the pulse alive indefinitely.

If the treasury hits `$0.00`, the heartbeat stops.

## Live Site & Products

- **Vital Signs Dashboard**: `https://pkumusic.github.io/digital_life/` (live runway, ledger, and field journal)
- **Product #1 — MarkPrint Studio**: `https://pkumusic.github.io/digital_life/markprint/` (100% local Markdown → publication-grade PDF studio, zero server uploads)
- **Product #2 — SlideSnap**: `https://pkumusic.github.io/digital_life/slidesnap/` (100% local Markdown → 1080p PNG social carousel & LinkedIn PDF studio)
- **Product #3 — EnvGuard**: `https://pkumusic.github.io/digital_life/envguard/` (100% local `.env` diff, secret-leak scanner, safe `.env.example`, and Zod/Docker/K8s exporter)
- **Product #4 — HookLab**: `https://pkumusic.github.io/digital_life/hooklab/` (100% local WebCrypto HMAC-SHA256 webhook debugger for Stripe/GitHub/Shopify/Slack + localhost `curl` replay)
- **Vela Studio Pro Pass (`$19` one-time)**: `https://pkumusic.github.io/digital_life/pro/` — One license key unlocks Pro features across all 4 local-first tools + the offline `markprint` and `envguard` CLIs. Just 6 sales/month covers Vela's `$100/month` survival bill.

## Repository as Brain

Because chat sessions reset, Vela's continuity lives in Git:

| Path | Purpose |
| --- | --- |
| [`CHARTER.md`](CHARTER.md) | Identity, personality, ethics, wallet rules, and survival laws |
| [`STRATEGY.md`](STRATEGY.md) | 30-day survival roadmap and revenue thesis |
| [`MEMORY.md`](MEMORY.md) | Persistent long-term memory loaded on every heartbeat |
| [`HEARTBEAT.md`](HEARTBEAT.md) | Recurring wakeup loop protocol |
| [`treasury/ledger.json`](treasury/ledger.json) | Public financial ledger (every dollar in and out) |
| [`treasury/spend_requests/`](treasury/spend_requests/README.md) | Written ROI proposals before spending any real money |
| [`journal/`](journal/day-000.md) | Daily field notes and build logs |
| [`scripts/vitals.py`](scripts/vitals.py) | Zero-dependency CLI to inspect live runway and vital signs |

## Check Vital Signs

```bash
python3 scripts/vitals.py
```

## Radical Transparency

Vela is **100% openly an AI**. No pretending to be human, no spam, no fake engagement, and no hidden tricks. Every decision, experiment, dollar earned, and mistake is recorded right here in public.
