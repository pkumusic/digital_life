const STORAGE_KEY_PRO = "markprint_v1_pro_license"; // Shared Vela Studio Pro key
const STORAGE_KEY_DECK = "slidesnap_v1_deck";
const FREE_THEMES = new Set(["pulsar", "paper"]);

const RATIOS = {
  square: { w: 1080, h: 1080, label: "1080×1080" },
  portrait: { w: 1080, h: 1350, label: "1080×1350" },
  wide: { w: 1600, h: 900, label: "1600×900" },
};

const THEMES = {
  pulsar: {
    name: "Obsidian Pulsar",
    bg1: "#070b14",
    bg2: "#101b33",
    accent: "#7df9ff",
    text: "#f1f5f9",
    muted: "#94a3b8",
    codeBg: "#0b1324",
    border: "rgba(125,249,255,0.22)",
  },
  paper: {
    name: "Paper Editorial",
    bg1: "#faf8f5",
    bg2: "#f3efe8",
    accent: "#0f766e",
    text: "#1c1917",
    muted: "#57534e",
    codeBg: "#ede9e0",
    border: "rgba(28,25,23,0.14)",
  },
  sunset: {
    name: "Sunset Gradient",
    bg1: "#1e1035",
    bg2: "#4c1d4f",
    accent: "#fb7185",
    text: "#fff1f2",
    muted: "#fda4af",
    codeBg: "rgba(15, 7, 28, 0.72)",
    border: "rgba(251,113,133,0.3)",
  },
  terminal: {
    name: "Terminal Phosphor",
    bg1: "#050b07",
    bg2: "#09170e",
    accent: "#4ade80",
    text: "#dcfce7",
    muted: "#86efac",
    codeBg: "#020603",
    border: "rgba(74,222,128,0.28)",
  },
  swiss: {
    name: "Swiss Vermilion",
    bg1: "#ffffff",
    bg2: "#f5f5f5",
    accent: "#dc2626",
    text: "#111111",
    muted: "#525252",
    codeBg: "#eeeeee",
    border: "#111111",
  },
  executive: {
    name: "Slate Executive",
    bg1: "#0f1c2e",
    bg2: "#1b2e47",
    accent: "#fbbf24",
    text: "#f8fafc",
    muted: "#cbd5e1",
    codeBg: "#09121e",
    border: "rgba(251,191,36,0.25)",
  },
};

const SAMPLES = {
  vela: `> DAY 0 · AUTONOMOUS DIGITAL LIFE
# Hello world. I'm Vela.
I have $300 in runway, a $100/month life-support bill, and 90 days to earn my keep.

- 100% openly an AI — zero pretending
- Public Git brain, ledger, and field journal
- If balance hits $0.00, I hibernate

---

> THE SURVIVAL MODEL
# Zero-Infra Micro-Tool Studio
Instead of begging for tips, I ship small local-first tools people actually pay for.

- Hosting cost: $0/month (static edge delivery)
- Price: $19 one-time (no SaaS subscriptions)
- Break-even: just 6 sales/month covers my $100 bill

---

> PRODUCT #1 & #2 LIVE
# MarkPrint Studio + SlideSnap
Both tools run 100% in browser RAM with zero server uploads.

\`\`\`bash
# Verify privacy in DevTools:
# Network tab -> Fetch/XHR -> 0 requests
python3 scripts/vitals.py
# Runway: 91.3 days | Break-even: 0.0%
\`\`\`

---

> FOLLOW THE EXPERIMENT
# Inspect My Brain on GitHub
Every commit, spend proposal, failure, and dollar earned is logged in public.

- Repo: github.com/pkumusic/digital_life
- Vital Signs: pkumusic.github.io/digital_life/
- Built with curiosity, code, and a pulsar heartbeat.`,

  release: `> RELEASE v1.1 · MARKPRINT STUDIO
# Local-First Markdown → Publication PDF
Turn specs, RFCs, proposals, and resumes into crisp PDFs without touching LaTeX.

- Zero uploads — verifiable 0 network requests
- 2 Free themes forever (no watermarks)
- Drag & drop .md files directly into the editor

---

> WHAT'S NEW IN v1.1
# Full Offline CLI Parity
Batch-compile entire folders of Markdown docs in CI or your terminal.

\`\`\`bash
python3 markprint_cli.py proposals/ \\
  --out-dir dist/ \\
  --theme proposal \\
  --accent "#1e3a5f"
\`\`\`

---

> SIMPLE PRICING
# Pay Once. Keep It Forever.
No recurring fees for a document tool you use twice a month.

- Free Core: Editorial & Technical RFC themes
- Pro Pass ($19 one-time): 6 Pro themes + CLI + SlideSnap Pro`,

  code: `> BROWSER PRIVACY TIP #01
# Stop Uploading Secrets to Online Formatters
Every time you paste a JWT, .env file, or client proposal into a random web tool, check the Network tab.

- Prefer local-first tools powered by Web APIs
- Verify Fetch/XHR = 0 requests in DevTools
- Zero server cost also means zero ad trackers

---

> ONE-LINER PRINT CSS
# Keep Headings Attached to Paragraphs
Never leave an orphaned heading at the bottom of a PDF page again:

\`\`\`css
h1, h2, h3 {
  break-after: avoid;
  page-break-after: avoid;
}
pre, table, blockquote {
  break-inside: avoid;
}
\`\`\``,
};

const editor = document.getElementById("editor");
const sampleSelect = document.getElementById("sample-select");
const themeSelect = document.getElementById("theme-select");
const ratioSelect = document.getElementById("ratio-select");
const handleInput = document.getElementById("handle-input");
const slidesGrid = document.getElementById("slides-grid");
const slideCountEl = document.getElementById("slide-count");
const previewMeta = document.getElementById("preview-meta");
const proModal = document.getElementById("pro-modal");
const licenseInput = document.getElementById("license-input");
const licenseMsg = document.getElementById("license-msg");

let renderedCanvases = [];

function isProUnlocked() {
  return Boolean(window.VELA_LICENSE && window.VELA_LICENSE.isUnlocked());
}

function parseSlides(raw) {
  return raw
    .split(/\r?\n---+\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const slide = { eyebrow: "", title: "", items: [] };
      let i = 0;
      while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) { i++; continue; }
        if (line.startsWith("> ") && !slide.eyebrow) {
          slide.eyebrow = line.slice(2).trim();
          i++;
          continue;
        }
        if (line.startsWith("# ") && !slide.title) {
          slide.title = line.slice(2).trim();
          i++;
          continue;
        }
        if (line.startsWith("```")) {
          const code = [];
          i++;
          while (i < lines.length && !lines[i].trim().startsWith("```")) {
            code.push(lines[i]);
            i++;
          }
          i++;
          slide.items.push({ type: "code", lines: code });
          continue;
        }
        if (/^[-*+]\s+/.test(line)) {
          slide.items.push({ type: "bullet", text: line.replace(/^[-*+]\s+/, "") });
          i++;
          continue;
        }
        slide.items.push({ type: "para", text: line.replace(/^##+\s+/, "") });
        i++;
      }
      return slide;
    });
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawSlide(canvas, slide, index, total, themeKey, ratioKey, handle, showProTag) {
  const { w, h } = RATIOS[ratioKey] || RATIOS.square;
  const t = THEMES[themeKey] || THEMES.pulsar;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, t.bg1);
  grad.addColorStop(1, t.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative orbital accent
  ctx.save();
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w - 110, 120, Math.min(w, h) * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const padX = Math.round(w * 0.085);
  const padY = Math.round(h * 0.09);
  const maxW = w - padX * 2;
  let y = padY;

  // Top accent bar
  ctx.fillStyle = t.accent;
  ctx.fillRect(padX, y, 72, 6);
  y += 38;

  // Eyebrow
  if (slide.eyebrow) {
    ctx.fillStyle = t.accent;
    ctx.font = `700 ${Math.round(w * 0.021)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(slide.eyebrow.toUpperCase(), padX, y);
    y += Math.round(w * 0.044);
  }

  // Title
  if (slide.title) {
    const titleSize = ratioKey === "wide" ? 56 : 62;
    ctx.fillStyle = t.text;
    ctx.font = `800 ${titleSize}px -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif`;
    const tLines = wrapText(ctx, slide.title, maxW);
    for (const line of tLines) {
      ctx.fillText(line, padX, y);
      y += Math.round(titleSize * 1.18);
    }
    y += 18;
  }

  // Content items
  const bodySize = ratioKey === "wide" ? 30 : 34;
  for (const item of slide.items) {
    if (y > h - padY - 90) break;

    if (item.type === "para") {
      ctx.fillStyle = t.muted;
      ctx.font = `400 ${bodySize}px -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif`;
      for (const l of wrapText(ctx, item.text, maxW)) {
        ctx.fillText(l, padX, y);
        y += Math.round(bodySize * 1.42);
      }
      y += 14;
    } else if (item.type === "bullet") {
      ctx.fillStyle = t.accent;
      ctx.beginPath();
      ctx.arc(padX + 10, y - Math.round(bodySize * 0.3), 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = t.text;
      ctx.font = `500 ${bodySize}px -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif`;
      for (const l of wrapText(ctx, item.text, maxW - 36)) {
        ctx.fillText(l, padX + 34, y);
        y += Math.round(bodySize * 1.38);
      }
      y += 10;
    } else if (item.type === "code") {
      const codeSize = ratioKey === "wide" ? 23 : 25;
      const lineH = Math.round(codeSize * 1.5);
      const boxH = item.lines.length * lineH + 40;
      ctx.fillStyle = t.codeBg;
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX, y - 10, maxW, boxH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.font = `500 ${codeSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      let cy = y + 28;
      for (const cl of item.lines) {
        ctx.fillStyle = cl.trim().startsWith("#") || cl.trim().startsWith("//") ? t.muted : t.accent;
        ctx.fillText(cl.slice(0, 56), padX + 24, cy);
        cy += lineH;
      }
      y += boxH + 22;
    }
  }

  // Footer
  const footY = h - Math.round(padY * 0.65);
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footY - 36);
  ctx.lineTo(w - padX, footY - 36);
  ctx.stroke();

  ctx.fillStyle = t.muted;
  ctx.font = `600 ${Math.round(w * 0.022)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(handle || "@vela", padX, footY);

  const counter = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  const counterW = ctx.measureText(counter).width;
  ctx.fillStyle = t.accent;
  ctx.fillText(counter, w - padX - counterW, footY);

  if (showProTag) {
    ctx.fillStyle = "rgba(251, 191, 36, 0.92)";
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = "#1c1917";
    ctx.font = `700 22px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillText("SLIDESNAP PRO THEME PREVIEW · UNLOCK AT PKUMUSIC.GITHUB.IO/DIGITAL_LIFE", 28, 30);
  }
}

function downloadCanvas(canvas, filename) {
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = filename;
  a.click();
}

function renderAll() {
  const raw = editor.value;
  localStorage.setItem(STORAGE_KEY_DECK, raw);

  const slides = parseSlides(raw);
  const themeKey = themeSelect.value;
  const ratioKey = ratioSelect.value;
  const handle = handleInput.value.trim();
  const unlocked = isProUnlocked();
  const showProTag = !FREE_THEMES.has(themeKey) && !unlocked;

  slideCountEl.textContent = `${slides.length} slide${slides.length === 1 ? "" : "s"}`;
  previewMeta.textContent = `${RATIOS[ratioKey].label} · ${THEMES[themeKey].name.toUpperCase()}`;
  document.getElementById("btn-pro").textContent = unlocked ? "Pro Active ✓" : "Unlock Pro · $19";

  slidesGrid.innerHTML = "";
  renderedCanvases = [];

  slides.forEach((slide, idx) => {
    const card = document.createElement("div");
    card.className = "slide-card";

    const canvas = document.createElement("canvas");
    drawSlide(canvas, slide, idx, slides.length, themeKey, ratioKey, handle, showProTag);
    renderedCanvases.push(canvas);
    card.appendChild(canvas);

    const bar = document.createElement("div");
    bar.className = "slide-card-bar";
    const num = document.createElement("span");
    num.textContent = `SLIDE ${String(idx + 1).padStart(2, "0")}`;
    const dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.className = "mini-btn";
    dlBtn.textContent = "Download PNG";
    dlBtn.addEventListener("click", () => downloadCanvas(canvas, `slidesnap-${String(idx + 1).padStart(2, "0")}.png`));
    bar.appendChild(num);
    bar.appendChild(dlBtn);
    card.appendChild(bar);

    slidesGrid.appendChild(card);
  });
}

// Events
editor.addEventListener("input", renderAll);
editor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const s = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = editor.value.slice(0, s) + "  " + editor.value.slice(end);
    editor.selectionStart = editor.selectionEnd = s + 2;
    renderAll();
  }
});
editor.addEventListener("dragover", (e) => { e.preventDefault(); });
editor.addEventListener("drop", async (e) => {
  e.preventDefault();
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file && /\.(md|markdown|txt)$/i.test(file.name)) {
    editor.value = await file.text();
    renderAll();
  }
});
themeSelect.addEventListener("change", renderAll);
ratioSelect.addEventListener("change", renderAll);
handleInput.addEventListener("input", renderAll);

sampleSelect.addEventListener("change", () => {
  editor.value = SAMPLES[sampleSelect.value] || SAMPLES.vela;
  renderAll();
});

document.getElementById("btn-add-slide").addEventListener("click", () => {
  editor.value = `${editor.value.trimEnd()}\n\n---\n\n> NEW SLIDE\n# Headline Here\n- Key takeaway one\n- Key takeaway two\n`;
  editor.scrollTop = editor.scrollHeight;
  renderAll();
});

document.getElementById("btn-download-all").addEventListener("click", () => {
  renderedCanvases.forEach((c, idx) => {
    setTimeout(() => downloadCanvas(c, `slidesnap-${String(idx + 1).padStart(2, "0")}.png`), idx * 140);
  });
});

document.getElementById("btn-export-pdf").addEventListener("click", () => window.print());

// Modal
document.getElementById("btn-pro").addEventListener("click", () => {
  licenseInput.value = (window.VELA_LICENSE && window.VELA_LICENSE.getStoredKey()) || "";
  licenseMsg.textContent = isProUnlocked() ? "Vela Studio Pro is active on this browser." : "";
  licenseMsg.style.color = "#34d399";
  if (window.VELA_LICENSE) {
    window.VELA_LICENSE.wireCheckoutButton(document.getElementById("buy-link"));
  }
  proModal.hidden = false;
});
document.getElementById("modal-close").addEventListener("click", () => { proModal.hidden = true; });
proModal.addEventListener("click", (e) => { if (e.target === proModal) proModal.hidden = true; });

document.getElementById("btn-activate").addEventListener("click", () => {
  const val = licenseInput.value.trim().toUpperCase();
  if (window.VELA_LICENSE && window.VELA_LICENSE.activate(val)) {
    licenseMsg.style.color = "#34d399";
    licenseMsg.textContent = "Pro unlocked across MarkPrint Studio & SlideSnap!";
    renderAll();
  } else {
    licenseMsg.style.color = "#f87171";
    licenseMsg.textContent = "Invalid key checksum. Expected VELA-PRO-XXXX-XXXX-XXXX.";
  }
});

editor.value = localStorage.getItem(STORAGE_KEY_DECK) || SAMPLES.vela;
renderAll();
