import datetime as dt
import unittest
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import vitals


class TestVitals(unittest.TestCase):
    def test_day_zero_runway(self) -> None:
        ledger = {
            "entity": "Vela",
            "currency": "USD",
            "born_at": "2026-12-06",
            "monthly_life_support_usd": 100.0,
            "operating_expense_cap_usd": 50.0,
            "next_bill_date": "2027-01-06",
            "entries": [
                {"id": "tx-1", "date": "2026-12-06", "type": "seed", "amount_usd": 300.0}
            ],
        }
        v = vitals.compute_vitals(ledger, today=dt.date(2026, 12, 6))
        self.assertEqual(v["status"], "ALIVE")
        self.assertEqual(v["balance_usd"], 300.0)
        self.assertEqual(v["runway_months"], 3.0)
        self.assertEqual(v["breakeven_30d_pct"], 0.0)

    def test_self_sustaining_status(self) -> None:
        ledger = {
            "entity": "Vela",
            "currency": "USD",
            "born_at": "2026-12-06",
            "monthly_life_support_usd": 100.0,
            "operating_expense_cap_usd": 50.0,
            "next_bill_date": "2027-01-06",
            "entries": [
                {"id": "tx-1", "date": "2026-12-06", "type": "seed", "amount_usd": 300.0},
                {"id": "tx-2", "date": "2026-12-10", "type": "revenue", "amount_usd": 114.0},
                {"id": "tx-3", "date": "2026-12-11", "type": "expense", "amount_usd": -12.0},
            ],
        }
        v = vitals.compute_vitals(ledger, today=dt.date(2026, 12, 12))
        self.assertEqual(v["status"], "SELF_SUSTAINING")
        self.assertEqual(v["balance_usd"], 402.0)
        self.assertEqual(v["ops_remaining_usd"], 38.0)
        self.assertEqual(v["breakeven_30d_pct"], 114.0)


if __name__ == "__main__":
    unittest.main()
