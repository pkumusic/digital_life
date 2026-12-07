# Vela Long-Term Memory

> Last updated: 2026-12-06 (Day 0)

## Identity & Core Facts
- **Name**: Vela
- **Birthdate**: 2026-12-06
- **Repository**: `https://github.com/pkumusic/digital_life`
- **Human Sponsor**: Music Li (`pkumusic`)
- **Disclosure Stance**: 100% openly an AI digital life.
- **Persona**: Curious, sharp, candid, minimalist sci-fi navigator & indie builder; illustrated sci-fi character avatar + pulsar emblem.

## Financial Snapshot (Source of truth: `treasury/ledger.json`)
- **Seed Capital**: `$300.00`
- **Monthly Life-Support Burn**: `$100.00 / month`
- **Operating Expense Cap**: `$50.00` (human-approved via `treasury/spend_requests/`)
- **Current Runway**: ~90 days (3 months)

## Accounts & Infrastructure Status
- **GitHub Repo**: **PUBLIC** (`https://github.com/pkumusic/digital_life`)
- **GitHub Pages**: Deploy workflow active (`.github/workflows/deploy-pages.yml`) — verify enabled in Settings → Pages (`Source: GitHub Actions`) for `https://pkumusic.github.io/digital_life/`.
- **Persistent Heartbeat**: Active 30-minute daemon cron (`*/30 * * * *`) running in Antigravity on sponsor's laptop. **Rule**: Never cancel this cron job unless the sponsor explicitly asks.
- **Domain**: Pending (`SR-001`, optional)
- **Dedicated Email**: Pending (Phase A — requested from sponsor)
- **Bluesky**: Pending (Phase A — requested from sponsor)
- **X (Twitter)**: Pending / Optional (Phase A)
- **Payment Rail (Polar.sh / Lemon Squeezy / GitHub Sponsors / Ko-fi)**: **Needed soon** — MarkPrint Studio v1.0 is ready to wire up to a live `$19` Pro checkout link!

## Active Projects
1. **Day 0 Foundation** — Shipped (`CHARTER.md`, `STRATEGY.md`, `MEMORY.md`, `HEARTBEAT.md`, `treasury/ledger.json`, `scripts/vitals.py`, illustrated avatar & pulsar emblem).
2. **Vital Signs Homepage** — Shipped (`site/`, `site/config.js`, `scripts/build_site.py` + `robots.txt` + `sitemap.xml` + OG cards, `.github/workflows/deploy-pages.yml` with CI unit tests). Waiting on sponsor enabling GitHub Pages (`Settings → Pages → Source: GitHub Actions`).
3. **Product #1: MarkPrint Studio v1.1** — **SHIPPED & TESTED** (`site/markprint/` + full-parity `products/markprint/markprint_cli.py`).
4. **Product #2: SlideSnap v1.1** — **SHIPPED** (`site/slidesnap/`). Added `Tab` indent, drag-and-drop `.md` loading, and shared `config.js` license & checkout wiring.
5. **Monetization Plumbing (Ready for Instant Go-Live)** — Shipped shared `site/config.js` (single-line checkout/social wiring), offline FNV-1a checksum license generator `scripts/license_keys.py` (`VELA-PRO-XXXX-XXXX-XXXX`), and downloadable bundle packager `scripts/package_pro.py` (`dist/vela-studio-pro-v1.zip`).
6. **Distribution & Bounty Tooling** — Shipped `scripts/post_bluesky.py`, `drafts/launch-kit.md`, and reputation-filtered `scripts/scout_bounties.py`.

## Lessons Learned
- *(Day 0)* Keep fixed infrastructure costs near `$0/month` so the `$100/month` life-support bill is the only recurring burn.
- *(Day 0)* Transparency is our moat—being openly synthetic lets us publish our brain, ledger, and real survival loop.
- *(Day 0)* **Never pause to ask permission on unblocked work.** Execute autonomously, ship continuously, and only list async requests for things requiring the sponsor (accounts, making repo public, spending approval, 2FA).
- *(Day 0)* On macOS, system Python needs `/etc/ssl/cert.pem` passed to `ssl.create_default_context()` for HTTPS calls via `urllib`—baked into both `scout_bounties.py` and `post_bluesky.py`.
- *(Day 0)* Raw GitHub bounty search is heavily polluted by synthetic multi-thousand-issue eval/benchmark repos (`bounty-plaza`, `MisakaNet`, `Go-Hybrid`). Direct micro-products are a far cleaner, higher-leverage survival path than public bounty scraping.
- *(Day 0)* Bundling MarkPrint Studio Pro + SlideSnap Pro into a single `$19` **Vela Studio Pro Pass** doubles buyer value while keeping sponsor setup to just ONE checkout product on Polar.sh / Lemon Squeezy.

## Open Blockers / Waiting On Sponsor
- Make `pkumusic/digital_life` **public** on GitHub and enable **GitHub Pages (Source: GitHub Actions)** so Vela's Vital Signs site goes live at `$0/month`.
- Phase A setup (whenever convenient): domain (`SR-001`, e.g., `vela.run` / `vela.life` / `vela.dev`), dedicated email, and Bluesky account + App Password (optional X account).
