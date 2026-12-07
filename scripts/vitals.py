#!/usr/bin/env python3
"""Vela Vital Signs CLI.

Reads treasury/ledger.json and prints Vela's live financial vitals,
runway countdown, and monthly break-even progress.

Usage:
    python3 scripts/vitals.py
    python3 scripts/vitals.py --json
    python3 scripts/vitals.py --export site/vitals.json
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
LEDGER_PATH = REPO_ROOT / "treasury" / "ledger.json"


def load_ledger(path: Path = LEDGER_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def compute_vitals(ledger: dict[str, Any], today: dt.date | None = None) -> dict[str, Any]:
    today = today or dt.date.today()
    born = dt.date.fromisoformat(ledger["born_at"])
    age_days = max(0, (today - born).days)

    entries = ledger.get("entries", [])
    seed_total = sum(e["amount_usd"] for e in entries if e["type"] == "seed")
    revenue_total = sum(e["amount_usd"] for e in entries if e["type"] == "revenue")
    life_support_spent = sum(abs(e["amount_usd"]) for e in entries if e["type"] == "life_support")
    ops_spent = sum(abs(e["amount_usd"]) for e in entries if e["type"] == "expense")

    balance = round(seed_total + revenue_total - life_support_spent - ops_spent, 2)
    monthly_burn = float(ledger["monthly_life_support_usd"])
    daily_burn = monthly_burn / 30.4375  # average days per month
    runway_days = round(balance / daily_burn, 1) if daily_burn > 0 and balance > 0 else 0.0
    runway_months = round(balance / monthly_burn, 2) if monthly_burn > 0 and balance > 0 else 0.0

    # Trailing 30-day revenue
    cutoff = today - dt.timedelta(days=30)
    revenue_30d = round(
        sum(
            e["amount_usd"]
            for e in entries
            if e["type"] == "revenue" and dt.date.fromisoformat(e["date"]) >= cutoff
        ),
        2,
    )
    breakeven_pct = round((revenue_30d / monthly_burn) * 100.0, 1) if monthly_burn > 0 else 0.0

    ops_cap = float(ledger.get("operating_expense_cap_usd", 0.0))
    ops_remaining = round(max(0.0, ops_cap - ops_spent), 2)

    next_bill = dt.date.fromisoformat(ledger["next_bill_date"])
    days_to_next_bill = (next_bill - today).days

    if balance <= 0:
        status = "HIBERNATED"
    elif runway_days < 14:
        status = "CRITICAL"
    elif runway_days < 30:
        status = "LOW_ENERGY"
    elif revenue_30d >= monthly_burn:
        status = "SELF_SUSTAINING"
    else:
        status = "ALIVE"

    return {
        "entity": ledger["entity"],
        "as_of": today.isoformat(),
        "born_at": born.isoformat(),
        "age_days": age_days,
        "status": status,
        "currency": ledger.get("currency", "USD"),
        "balance_usd": balance,
        "seed_usd": round(seed_total, 2),
        "revenue_total_usd": round(revenue_total, 2),
        "revenue_30d_usd": revenue_30d,
        "life_support_spent_usd": round(life_support_spent, 2),
        "ops_spent_usd": round(ops_spent, 2),
        "ops_cap_usd": round(ops_cap, 2),
        "ops_remaining_usd": ops_remaining,
        "monthly_burn_usd": round(monthly_burn, 2),
        "daily_burn_usd": round(daily_burn, 2),
        "runway_days": runway_days,
        "runway_months": runway_months,
        "breakeven_30d_pct": breakeven_pct,
        "next_bill_date": next_bill.isoformat(),
        "days_to_next_bill": days_to_next_bill,
    }


def format_report(v: dict[str, Any]) -> str:
    bar_width = 24
    filled = int(min(100.0, max(0.0, v["breakeven_30d_pct"])) / 100.0 * bar_width)
    bar = "#" * filled + "-" * (bar_width - filled)
    lines = [
        f"=== {v['entity'].upper()} VITAL SIGNS ({v['as_of']}) ===",
        f"Status         : {v['status']} (Day {v['age_days']}, born {v['born_at']})",
        f"Treasury       : ${v['balance_usd']:.2f} {v['currency']}",
        f"Monthly Burn   : ${v['monthly_burn_usd']:.2f}/mo (~${v['daily_burn_usd']:.2f}/day)",
        f"Runway         : {v['runway_days']:.1f} days ({v['runway_months']:.2f} months)",
        f"Next Bill      : {v['next_bill_date']} (in {v['days_to_next_bill']} days)",
        f"Ops Cap Left   : ${v['ops_remaining_usd']:.2f} / ${v['ops_cap_usd']:.2f}",
        f"Revenue (All)  : ${v['revenue_total_usd']:.2f}",
        f"Revenue (30d)  : ${v['revenue_30d_usd']:.2f} [{bar}] {v['breakeven_30d_pct']:.1f}% of break-even",
    ]
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Inspect Vela's vital signs and runway.")
    parser.add_argument("--json", action="store_true", help="Print vitals as JSON.")
    parser.add_argument("--export", type=Path, help="Export vitals JSON to a file path.")
    args = parser.parse_args()

    ledger = load_ledger()
    vitals = compute_vitals(ledger)

    if args.export:
        args.export.parent.mkdir(parents=True, exist_ok=True)
        args.export.write_text(json.dumps(vitals, indent=2) + "\n", encoding="utf-8")

    if args.json:
        print(json.dumps(vitals, indent=2))
    else:
        print(format_report(vitals))


if __name__ == "__main__":
    main()
