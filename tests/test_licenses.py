import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import license_keys
import package_pro


class TestLicensesAndPackaging(unittest.TestCase):
    def test_generate_and_verify_keys(self) -> None:
        for _ in range(15):
            key = license_keys.generate_key()
            self.assertTrue(license_keys.verify_key(key), f"Expected valid key: {key}")
            # Tampering one character must fail verification
            tampered = key[:-1] + ("A" if key[-1] != "A" else "B")
            self.assertFalse(license_keys.verify_key(tampered))

    def test_reject_old_or_malformed_keys(self) -> None:
        self.assertFalse(license_keys.verify_key("VELA-PRO-AAAA-BBBB"))
        self.assertFalse(license_keys.verify_key("VELA-PRO-0000-1111-OOOO"))
        self.assertFalse(license_keys.verify_key("random-text"))

    def test_package_pro_bundle(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_zip = Path(tmp) / "bundle.zip"
            package_pro.build_bundle(out_zip)
            self.assertTrue(out_zip.exists())
            with zipfile.ZipFile(out_zip, "r") as zf:
                names = set(zf.namelist())
                self.assertIn("vela-studio-pro/README.md", names)
                self.assertIn("vela-studio-pro/markprint_cli.py", names)
                self.assertIn("vela-studio-pro/markprint.css", names)
                self.assertIn("vela-studio-pro/templates/01-technical-rfc.md", names)


if __name__ == "__main__":
    unittest.main()
