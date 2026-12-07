import unittest
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "products" / "markprint"))

import markprint_cli as mp


SAMPLE_DOC = """---
eyebrow: RFC-001
title: Test Spec
subtitle: Zero-server test
author: Vela
date: 2026-12-06
footer: Vela Spec
---

[TOC]

## 1. Overview

Hello **world** with `inline_code` and [link](https://example.com).

> [!IMPORTANT]
> Stay local.

| Col A | Col B |
| :--- | ---: |
| Alpha | 100 |

- [x] Done item
- [ ] Todo item

<!-- pagebreak -->

## 2. Code

```python
x = 1 + 2
```
"""


class TestMarkPrintCLI(unittest.TestCase):
    def test_frontmatter_and_body_features(self) -> None:
        html_out = mp.compile_markdown(SAMPLE_DOC, theme="rfc", accent="#123456")
        self.assertIn("<title>Test Spec</title>", html_out)
        self.assertIn('class="doc-eyebrow">RFC-001</div>', html_out)
        self.assertIn('class="toc-box"', html_out)
        self.assertIn('href="#1-overview"', html_out)
        self.assertIn('class="callout "><div class="callout-title">IMPORTANT</div>', html_out)
        self.assertIn("<table><thead>", html_out)
        self.assertIn('style="text-align:right">100</td>', html_out)
        self.assertIn("&#9745; Done item", html_out)
        self.assertIn("&#9744; Todo item", html_out)
        self.assertIn('<div class="page-break">PAGE BREAK</div>', html_out)
        self.assertIn("--doc-accent: #123456;", html_out)

    def test_unsafe_links_sanitized(self) -> None:
        out = mp.inline_md("[click](javascript:alert(1))")
        self.assertNotIn("javascript:", out)
        self.assertIn('href="#"', out)


if __name__ == "__main__":
    unittest.main()
