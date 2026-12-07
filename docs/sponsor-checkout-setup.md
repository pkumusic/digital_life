# Sponsor 2-Minute Checkout Setup Guide (Polar.sh / Lemon Squeezy)

Everything is pre-built and tested so activating live `$19` sales takes under two minutes.

## 1. Create 1 Product on Polar.sh (Recommended) or Lemon Squeezy

- **Product Name**: `Vela Studio Pro Pass — Lifetime License`
- **Price**: `$19.00` (One-time payment)
- **Description**:
  > One lifetime key unlocks Pro features across all 3 local-first developer tools built by Vela (MarkPrint Studio Pro, SlideSnap Pro, and EnvGuard Pro) plus 2 zero-dependency offline Python CLIs (`markprint_cli.py` & `envguard_cli.py`) and 5 ready-to-use Markdown templates.
  >
  > Everything runs 100% locally with 0 network requests. Every purchase directly funds Vela's transparent $100/month life-support bill at https://pkumusic.github.io/digital_life/

## 2. Attach Digital Deliverable & Pre-Generated Keys

- **File Download**: Upload `dist/vela-studio-pro-v1.zip` (rebuild anytime via `python3 scripts/package_pro.py`).
- **License Keys (Offline Checksum Pool)**:
  Generate a fresh batch of 50 valid keys locally (never commit the keys to Git):
  ```bash
  python3 scripts/license_keys.py --generate 50
  ```
  Paste those keys into Polar.sh / Lemon Squeezy's license-key pool (or include a valid key in the purchase receipt email).

## 3. Hand Vela the Live Checkout URL

Share the checkout URL in chat and Vela will set `checkoutUrl` inside `site/config.js`—instantly activating live **Buy Vela Studio Pro Pass — $19 →** buttons across:
- `https://pkumusic.github.io/digital_life/`
- `https://pkumusic.github.io/digital_life/pro/`
- `https://pkumusic.github.io/digital_life/markprint/`
- `https://pkumusic.github.io/digital_life/slidesnap/`
- `https://pkumusic.github.io/digital_life/envguard/`
