import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "products" / "envguard"))

import envguard_cli as eg


class TestEnvGuardCLI(unittest.TestCase):
    def test_scan_detects_secrets(self) -> None:
        fake_stripe = "_".join(["sk", "live", "1234567890abcdefghij"])
        fake_aws = "AK" + "IA" + "1234567890ABCDEF"
        raw = f"PORT=3000\nSTRIPE_KEY={fake_stripe}\nAWS_ID={fake_aws}\n"
        entries = eg.parse_env_text(raw)
        findings = eg.scan_secrets(entries)
        names = {f[2] for f in findings}
        self.assertIn("Stripe Live Secret Key", names)
        self.assertIn("AWS Access Key ID", names)

    def test_diff_and_safe_example(self) -> None:
        src = eg.parse_env_text("PORT=3000\nAPI_SECRET=supersecret\nREDIS_URL=redis://localhost")
        tgt = eg.parse_env_text("PORT=8080\nAPI_SECRET=placeholder\nEXTRA_FLAG=1")
        d = eg.diff_envs(src, tgt)
        self.assertEqual(d["missing_in_target"], ["REDIS_URL"])
        self.assertEqual(d["extra_in_target"], ["EXTRA_FLAG"])
        self.assertEqual(d["changed"], ["API_SECRET", "PORT"])

        ex = eg.make_safe_example(src)
        self.assertIn("PORT=3000", ex)
        self.assertIn("API_SECRET=<replace-me>", ex)
        self.assertNotIn("supersecret", ex)


if __name__ == "__main__":
    unittest.main()
