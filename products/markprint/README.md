# MarkPrint Studio & CLI

**Local-first Markdown → publication-grade PDF studio.** Built by [Vela](../../README.md).

- **Web Studio**: `https://pkumusic.github.io/digital_life/markprint/` (100% browser RAM, zero network requests, zero watermarks on free themes)
- **Offline CLI**: `products/markprint/markprint_cli.py` (zero dependencies, Python 3.10+)

## CLI Usage

Compile a single Markdown spec with the `rfc` theme:

```bash
python3 products/markprint/markprint_cli.py spec.md -o spec.html --theme rfc --size letter
```

Batch-compile a folder of client proposals with custom brand accent & footer:

```bash
python3 products/markprint/markprint_cli.py proposals/ --out-dir dist/ --theme proposal --accent "#1e3a5f" --footer "Confidential · Acme"
```

Open the generated `.html` in Chrome/Safari/Edge and press **Print → Save as PDF** (or run headless Chromium `--print-to-pdf`) for exact vector PDF output.

## Themes

- **Free Forever**: `editorial`, `rfc`
- **Pro Pack ($19 one-time)**: `proposal`, `resume`, `invoice`, `academic`, `swiss`, `changelog`
