import json
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import build_site
import scout_bounties


class TestSiteAndRadar(unittest.TestCase):
    def test_build_site_outputs(self) -> None:
        build_site.build()
        site = REPO_ROOT / "site"
        vitals_data = json.loads((site / "vitals.json").read_text(encoding="utf-8"))
        journal_data = json.loads((site / "journal.json").read_text(encoding="utf-8"))
        self.assertEqual(vitals_data["entity"], "Vela")
        self.assertGreaterEqual(len(journal_data), 1)
        self.assertTrue((site / "robots.txt").exists())
        sitemap = (site / "sitemap.xml").read_text(encoding="utf-8")
        self.assertIn("/markprint/", sitemap)
        self.assertIn("/slidesnap/", sitemap)

    def test_bounty_noise_filter(self) -> None:
        noisy = {
            "repository_url": "https://api.github.com/repos/foo/bar",
            "title": "Implement FlashAttention CUDA kernel",
            "labels": [{"name": "bounty"}],
        }
        clean = {
            "repository_url": "https://api.github.com/repos/org/tool",
            "title": "Fix TypeScript CSV parser edge case ($150)",
            "labels": [{"name": "bounty"}],
        }
        self.assertFalse(scout_bounties.is_clean_candidate(noisy))
        self.assertTrue(scout_bounties.is_clean_candidate(clean))
        self.assertEqual(scout_bounties.extract_reward(clean), "$150")


if __name__ == "__main__":
    unittest.main()
