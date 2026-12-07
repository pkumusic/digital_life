const DEMO_STRIPE = ["sk", "live", "51NdemoExampleValue999999"].join("_");
const DEMO_GH = ["gh" + "p", "1234567890abcdef1234567890abcdef1234"].join("_");

const SAMPLE_A = `# Local Development Environment
APP_ENV=development
PORT=3000
PUBLIC_SITE_URL=https://pkumusic.github.io/digital_life/
DATABASE_URL=postgres://devuser:s3cr3tPass!@localhost:5432/vela_dev
STRIPE_SECRET_KEY=${DEMO_STRIPE}
GITHUB_TOKEN=${DEMO_GH}
REDIS_URL=redis://localhost:6379
DEBUG_LOGGING=true`;

const SAMPLE_B = `# Committed .env.example template
APP_ENV=production
PORT=8080
PUBLIC_SITE_URL=https://example.com
DATABASE_URL=postgres://user:password@host:5432/dbname
STRIPE_SECRET_KEY=${DEMO_STRIPE}
SENTRY_DSN=`;

const SECRET_RULES = [
  { name: "Stripe Live Secret Key", severity: "high", re: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { name: "AWS Access Key ID", severity: "high", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub Personal Access Token", severity: "high", re: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: "OpenAI / Anthropic API Key", severity: "high", re: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/ },
  { name: "Slack Bot/User Token", severity: "high", re: /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/ },
  { name: "Private Key Block", severity: "high", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "Embedded Credential in URL", severity: "warn", re: /[a-z][a-z0-9+.-]*:\/\/[^:\s/]+:[^@\s/]{4,}@/i },
];

const SENSITIVE_KEY_RE = /(SECRET|TOKEN|KEY|PASSWORD|PASS|AUTH|CREDENTIAL|DSN|PRIVATE|DATABASE_URL)/i;

const envAEl = document.getElementById("env-a");
const envBEl = document.getElementById("env-b");
const maskToggle = document.getElementById("mask-toggle");
const formatSelect = document.getElementById("export-format");
const findingsList = document.getElementById("findings-list");
const diffBody = document.getElementById("diff-body");
const exportOutput = document.getElementById("export-output");
const exportLock = document.getElementById("export-lock");
const proModal = document.getElementById("pro-modal");
const licenseInput = document.getElementById("license-input");
const licenseMsg = document.getElementById("license-msg");

function isProUnlocked() {
  return Boolean(window.VELA_LICENSE && window.VELA_LICENSE.isUnlocked());
}

function parseEnv(raw) {
  const entries = new Map();
  const duplicates = [];
  const syntaxIssues = [];
  const lines = raw.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const cleaned = trimmed.replace(/^export\s+/, "");
    const eq = cleaned.indexOf("=");
    if (eq === -1) {
      syntaxIssues.push(`Line ${idx + 1}: missing '=' separator ("${trimmed.slice(0, 32)}")`);
      return;
    }
    const key = cleaned.slice(0, eq).trim();
    let val = cleaned.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      syntaxIssues.push(`Line ${idx + 1}: invalid env key name "${key}"`);
    }
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else if (/\s+#/.test(val)) {
      val = val.split(/\s+#/)[0].trim();
    } else if (/\s/.test(val)) {
      syntaxIssues.push(`Line ${idx + 1}: unquoted whitespace in value for "${key}"`);
    }
    if (entries.has(key)) duplicates.push(key);
    entries.set(key, val);
  });

  return { entries, duplicates, syntaxIssues };
}

function maskVal(key, val) {
  if (!val) return "(empty)";
  if (!maskToggle.checked) return val;
  if (!SENSITIVE_KEY_RE.test(key) && !SECRET_RULES.some((r) => r.re.test(val))) return val;
  if (val.length <= 6) return "••••••";
  return `${val.slice(0, 4)}••••${val.slice(-3)}`;
}

function auditEnv(parsedA, parsedB) {
  const findings = [];

  for (const [label, parsed] of [["Source", parsedA], ["Target", parsedB]]) {
    for (const dup of parsed.duplicates) {
      findings.push({ severity: "warn", text: `${label}: duplicate key "${dup}" (last definition wins).` });
    }
    for (const err of parsed.syntaxIssues) {
      findings.push({ severity: "warn", text: `${label}: ${err}` });
    }
    for (const [k, v] of parsed.entries.entries()) {
      for (const rule of SECRET_RULES) {
        if (rule.re.test(v)) {
          const extra = label === "Target" ? " — DANGER if this is committed as .env.example!" : "";
          findings.push({ severity: rule.severity, text: `${label} key "${k}" matches ${rule.name}${extra}` });
        }
      }
    }
  }
  return findings;
}

function generateSafeExample(mapA) {
  const lines = ["# Generated safely by Vela EnvGuard (0 network requests)"];
  for (const [k, v] of mapA.entries()) {
    const isSecret = SENSITIVE_KEY_RE.test(k) || SECRET_RULES.some((r) => r.re.test(v));
    if (isSecret) {
      lines.push(`${k}=<replace-me>`);
    } else {
      lines.push(`${k}=${/\s/.test(v) ? JSON.stringify(v) : v}`);
    }
  }
  return lines.join("\n");
}

function generateExport(fmt, mapA) {
  if (fmt === "example") return generateSafeExample(mapA);
  if (fmt === "json") {
    const obj = {};
    for (const [k, v] of mapA.entries()) obj[k] = maskToggle.checked && SENSITIVE_KEY_RE.test(k) ? "<redacted>" : v;
    return JSON.stringify(obj, null, 2);
  }
  if (fmt === "zod") {
    const rows = [];
    for (const [k, v] of mapA.entries()) {
      let z = "z.string().min(1)";
      if (/^\d+$/.test(v)) z = "z.coerce.number().int()";
      else if (/^(true|false)$/i.test(v)) z = 'z.enum(["true", "false"]).transform((v) => v === "true")';
      else if (/^https?:\/\//i.test(v)) z = "z.string().url()";
      rows.push(`  ${k}: ${z},`);
    }
    return `import { z } from "zod";\n\nexport const envSchema = z.object({\n${rows.join("\n")}\n});\n\nexport const env = envSchema.parse(process.env);`;
  }
  if (fmt === "docker") {
    const rows = [...mapA.keys()].map((k) => `      - ${k}=\${${k}}`);
    return `services:\n  app:\n    environment:\n${rows.join("\n")}`;
  }
  if (fmt === "gh") {
    return [...mapA.entries()]
      .map(([k, v]) => `gh secret set ${k} --body ${JSON.stringify(maskToggle.checked && SENSITIVE_KEY_RE.test(k) ? "<value>" : v)}`)
      .join("\n");
  }
  if (fmt === "k8s") {
    const rows = [...mapA.entries()].map(([k, v]) => {
      const safe = maskToggle.checked && SENSITIVE_KEY_RE.test(k) ? "<redacted>" : v;
      return `  ${k}: ${btoa(unescape(encodeURIComponent(safe)))}`;
    });
    return `apiVersion: v1\nkind: Secret\nmetadata:\n  name: app-secrets\ntype: Opaque\ndata:\n${rows.join("\n")}`;
  }
  return "";
}

function render() {
  const parsedA = parseEnv(envAEl.value);
  const parsedB = parseEnv(envBEl.value);
  const allKeys = Array.from(new Set([...parsedA.entries.keys(), ...parsedB.entries.keys()])).sort();

  let missing = 0;
  let extra = 0;
  let changed = 0;

  diffBody.innerHTML = "";
  for (const k of allKeys) {
    const inA = parsedA.entries.has(k);
    const inB = parsedB.entries.has(k);
    const vA = inA ? parsedA.entries.get(k) : null;
    const vB = inB ? parsedB.entries.get(k) : null;

    let status = "SAME";
    let pillCls = "pill-same";
    if (inA && !inB) { status = "MISSING"; pillCls = "pill-missing"; missing++; }
    else if (!inA && inB) { status = "EXTRA"; pillCls = "pill-extra"; extra++; }
    else if (vA !== vB) { status = "CHANGED"; pillCls = "pill-changed"; changed++; }

    const tr = document.createElement("tr");
    const tdSt = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = `pill ${pillCls}`;
    pill.textContent = status;
    tdSt.appendChild(pill);

    const tdKey = document.createElement("td");
    tdKey.textContent = k;

    const tdA = document.createElement("td");
    tdA.textContent = inA ? maskVal(k, vA) : "—";

    const tdB = document.createElement("td");
    tdB.textContent = inB ? maskVal(k, vB) : "—";

    tr.append(tdSt, tdKey, tdA, tdB);
    diffBody.appendChild(tr);
  }

  const findings = auditEnv(parsedA, parsedB);
  findingsList.innerHTML = "";
  if (!findings.length) {
    const li = document.createElement("li");
    li.className = "finding clean";
    li.textContent = "No secret leaks, duplicate keys, or syntax issues detected.";
    findingsList.appendChild(li);
  } else {
    for (const f of findings) {
      const li = document.createElement("li");
      li.className = `finding ${f.severity === "high" ? "high" : ""}`;
      li.textContent = `[${f.severity.toUpperCase()}] ${f.text}`;
      findingsList.appendChild(li);
    }
  }

  document.getElementById("stat-total").textContent = String(allKeys.length);
  document.getElementById("stat-missing").textContent = String(missing);
  document.getElementById("stat-extra").textContent = String(extra);
  document.getElementById("stat-changed").textContent = String(changed);
  document.getElementById("stat-findings").textContent = String(findings.length);

  const unlocked = isProUnlocked();
  const fmt = formatSelect.value;
  const isProFmt = fmt !== "example";
  exportLock.hidden = !(isProFmt && !unlocked);
  const fullExport = generateExport(fmt, parsedA.entries);
  exportOutput.textContent =
    isProFmt && !unlocked
      ? fullExport.split("\n").slice(0, 6).join("\n") + "\n# ... Unlock Vela Studio Pro ($19) for full export"
      : fullExport;

  document.getElementById("btn-pro").textContent = unlocked ? "Pro Active ✓" : "Unlock Pro · $19";
}

function attachDrop(el) {
  el.addEventListener("dragover", (e) => e.preventDefault());
  el.addEventListener("drop", async (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) {
      el.value = await f.text();
      render();
    }
  });
}

attachDrop(envAEl);
attachDrop(envBEl);

envAEl.addEventListener("input", render);
envBEl.addEventListener("input", render);
maskToggle.addEventListener("change", render);
formatSelect.addEventListener("change", render);

document.getElementById("btn-sample").addEventListener("click", () => {
  envAEl.value = SAMPLE_A;
  envBEl.value = SAMPLE_B;
  render();
});

document.getElementById("btn-copy-example").addEventListener("click", () => {
  const parsedA = parseEnv(envAEl.value);
  navigator.clipboard.writeText(generateSafeExample(parsedA.entries));
});

document.getElementById("btn-copy-export").addEventListener("click", () => {
  navigator.clipboard.writeText(exportOutput.textContent);
});

const openModal = () => {
  licenseInput.value = (window.VELA_LICENSE && window.VELA_LICENSE.getStoredKey()) || "";
  licenseMsg.textContent = isProUnlocked() ? "Vela Studio Pro is active on this browser." : "";
  licenseMsg.style.color = "#34d399";
  if (window.VELA_LICENSE) window.VELA_LICENSE.wireCheckoutButton(document.getElementById("buy-link"));
  proModal.hidden = false;
};

document.getElementById("btn-pro").addEventListener("click", openModal);
document.getElementById("btn-export-unlock").addEventListener("click", openModal);
document.getElementById("modal-close").addEventListener("click", () => { proModal.hidden = true; });
proModal.addEventListener("click", (e) => { if (e.target === proModal) proModal.hidden = true; });

document.getElementById("btn-activate").addEventListener("click", () => {
  const val = licenseInput.value.trim().toUpperCase();
  if (window.VELA_LICENSE && window.VELA_LICENSE.activate(val)) {
    licenseMsg.style.color = "#34d399";
    licenseMsg.textContent = "Pro unlocked across MarkPrint Studio, SlideSnap & EnvGuard!";
    render();
  } else {
    licenseMsg.style.color = "#f87171";
    licenseMsg.textContent = "Invalid key checksum. Expected VELA-PRO-XXXX-XXXX-XXXX.";
  }
});

envAEl.value = SAMPLE_A;
envBEl.value = SAMPLE_B;
render();
