const DEMO_SECRET = ["wh" + "sec", "local_demo_signing_key_2026"].join("_");
const DEFAULT_PAYLOAD = JSON.stringify(
  {
    id: "evt_vela_001",
    type: "checkout.session.completed",
    created: 1796600000,
    data: { object: { amount_total: 1900, currency: "usd", product: "Vela Studio Pro Pass" } },
  },
  null,
  2
);

const providerEl = document.getElementById("provider-select");
const secretEl = document.getElementById("secret-input");
const tsEl = document.getElementById("ts-input");
const urlEl = document.getElementById("url-input");
const payloadEl = document.getElementById("payload-input");
const headerOut = document.getElementById("header-output");
const hexOut = document.getElementById("hex-output");
const b64Out = document.getElementById("b64-output");
const verifyEl = document.getElementById("verify-input");
const verifyResult = document.getElementById("verify-result");
const curlOut = document.getElementById("curl-output");
const langEl = document.getElementById("lang-select");
const snippetOut = document.getElementById("snippet-output");
const codeLock = document.getElementById("code-lock");
const proModal = document.getElementById("pro-modal");
const licenseInput = document.getElementById("license-input");
const licenseMsg = document.getElementById("license-msg");

function isProUnlocked() {
  return Boolean(window.VELA_LICENSE && window.VELA_LICENSE.isUnlocked());
}

async function hmacSha256(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
  const hex = Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
  let bin = "";
  for (const b of sig) bin += String.fromCharCode(b);
  const b64 = btoa(bin);
  return { hex, b64 };
}

function buildSignedInput(provider, ts, rawBody) {
  if (provider === "stripe") return `${ts}.${rawBody}`;
  if (provider === "slack") return `v0:${ts}:${rawBody}`;
  return rawBody;
}

function formatHeader(provider, ts, hex, b64) {
  if (provider === "stripe") return { name: "Stripe-Signature", value: `t=${ts},v1=${hex}` };
  if (provider === "github") return { name: "X-Hub-Signature-256", value: `sha256=${hex}` };
  if (provider === "shopify") return { name: "X-Shopify-Hmac-Sha256", value: b64 };
  if (provider === "slack") return { name: "X-Slack-Signature", value: `v0=${hex}` };
  return { name: "X-Signature-256", value: `sha256=${hex}` };
}

function buildCurl(provider, url, ts, header, rawBody) {
  const safeBody = rawBody.replace(/'/g, "'\\''");
  const lines = [
    `curl -i -X POST '${url || "http://localhost:3000/api/webhooks"}' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -H '${header.name}: ${header.value}' \\`,
  ];
  if (provider === "slack") {
    lines.push(`  -H 'X-Slack-Request-Timestamp: ${ts}' \\`);
  }
  lines.push(`  --data-raw '${safeBody}'`);
  return lines.join("\n");
}

function buildMiddlewareSnippet(provider, lang) {
  if (lang === "node") {
    if (provider === "stripe") {
      return `import crypto from "node:crypto";

export function verifyStripeWebhook(rawBody: string, header: string, secret: string): boolean {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=")));
  if (!parts.t || !parts.v1) return false;
  const expected = crypto.createHmac("sha256", secret).update(\`\${parts.t}.\${rawBody}\`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(parts.v1, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}`;
    }
    const headerNote = provider === "shopify" ? 'digest("base64")' : 'digest("hex")';
    const prefix = provider === "github" || provider === "generic" ? '"sha256=" + ' : provider === "slack" ? '"v0=" + ' : "";
    const msgExpr = provider === "slack" ? "`v0:${timestamp}:${rawBody}`" : "rawBody";
    return `import crypto from "node:crypto";

export function verifyWebhook(rawBody: string, givenSig: string, secret: string${provider === "slack" ? ", timestamp: string" : ""}): boolean {
  const expected = ${prefix}crypto.createHmac("sha256", secret).update(${msgExpr}).${headerNote};
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(givenSig.trim(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}`;
  }

  if (lang === "python") {
    const isB64 = provider === "shopify";
    const msgExpr =
      provider === "stripe"
        ? 'f"{ts}.{raw_body}"'
        : provider === "slack"
        ? 'f"v0:{ts}:{raw_body}"'
        : "raw_body";
    const digestExpr = isB64
      ? "base64.b64encode(mac.digest()).decode()"
      : provider === "github" || provider === "generic"
      ? 'f"sha256={mac.hexdigest()}"'
      : provider === "slack"
      ? 'f"v0={mac.hexdigest()}"'
      : "mac.hexdigest()";
    return `import base64, hashlib, hmac

def verify_webhook(raw_body: str, given_sig: str, secret: str${provider === "stripe" || provider === "slack" ? ", ts: str" : ""}) -> bool:
    mac = hmac.new(secret.encode("utf-8"), (${msgExpr}).encode("utf-8"), hashlib.sha256)
    expected = ${digestExpr}
    return hmac.compare_digest(expected, given_sig.strip())`;
  }

  // Go
  const isB64 = provider === "shopify";
  return `package webhook

import (
\t"crypto/hmac"
\t"crypto/sha256"
\t"${isB64 ? "encoding/base64" : "encoding/hex"}"
)

func Verify(rawBody []byte, givenSig, secret string) bool {
\tmac := hmac.New(sha256.New, []byte(secret))
\tmac.Write(rawBody)
\texpected := ${isB64 ? "base64.StdEncoding.EncodeToString(mac.Sum(nil))" : 'hex.EncodeToString(mac.Sum(nil))'}
\treturn hmac.Equal([]byte(expected), []byte(givenSig))
}`;
}

async function render() {
  const provider = providerEl.value;
  const secret = secretEl.value;
  const ts = tsEl.value.trim() || String(Math.floor(Date.now() / 1000));
  const rawBody = payloadEl.value;

  const signedInput = buildSignedInput(provider, ts, rawBody);
  const { hex, b64 } = await hmacSha256(secret, signedInput);
  const header = formatHeader(provider, ts, hex, b64);

  headerOut.textContent = `${header.name}: ${header.value}`;
  hexOut.textContent = hex;
  b64Out.textContent = b64;
  curlOut.textContent = buildCurl(provider, urlEl.value.trim(), ts, header, rawBody);

  // Live verifier
  const pasted = verifyEl.value.trim();
  if (!pasted) {
    verifyResult.className = "verify-result";
    verifyResult.textContent = "Paste an incoming header above to verify against this secret & raw payload.";
  } else {
    const normalized = pasted.replace(/^[^:]+:\s*/, "").trim();
    const candidates = new Set([header.value, hex, b64, `sha256=${hex}`, `v0=${hex}`]);
    if (provider === "stripe") {
      const m = /v1=([a-f0-9]{64})/i.exec(normalized);
      if (m) candidates.add(m[1].toLowerCase());
    }
    const matched = candidates.has(normalized) || (provider === "stripe" && normalized.includes(`v1=${hex}`));
    if (matched) {
      verifyResult.className = "verify-result ok";
      verifyResult.textContent = "MATCH ✓ Signature verified against exact raw payload & secret.";
    } else {
      // Check trailing newline pitfall
      const alt = await hmacSha256(secret, buildSignedInput(provider, ts, rawBody.endsWith("\n") ? rawBody.slice(0, -1) : `${rawBody}\n`));
      const nlHint = normalized.includes(alt.hex) || normalized === alt.b64
        ? " Hint: trailing newline difference detected!"
        : " Check raw body whitespace, timestamp, or signing secret.";
      verifyResult.className = "verify-result fail";
      verifyResult.textContent = `MISMATCH ✗ Computed digest does not match pasted value.${nlHint}`;
    }
  }

  const unlocked = isProUnlocked();
  const fullSnippet = buildMiddlewareSnippet(provider, langEl.value);
  codeLock.hidden = unlocked;
  snippetOut.textContent = unlocked
    ? fullSnippet
    : fullSnippet.split("\n").slice(0, 5).join("\n") + "\n// ... Unlock Vela Studio Pro ($19) for full verified middleware";
  document.getElementById("btn-pro").textContent = unlocked ? "Pro Active ✓" : "Unlock Pro · $19";
}

for (const el of [providerEl, secretEl, tsEl, urlEl, payloadEl, verifyEl, langEl]) {
  el.addEventListener("input", () => { render(); });
  el.addEventListener("change", () => { render(); });
}

document.getElementById("btn-now").addEventListener("click", () => {
  tsEl.value = String(Math.floor(Date.now() / 1000));
  render();
});

document.getElementById("btn-copy-header").addEventListener("click", () => {
  navigator.clipboard.writeText(headerOut.textContent);
});

const copyCurl = () => navigator.clipboard.writeText(curlOut.textContent);
document.getElementById("btn-copy-curl").addEventListener("click", copyCurl);
document.getElementById("btn-copy-curl-2").addEventListener("click", copyCurl);

const openModal = () => {
  licenseInput.value = (window.VELA_LICENSE && window.VELA_LICENSE.getStoredKey()) || "";
  licenseMsg.textContent = isProUnlocked() ? "Vela Studio Pro is active on this browser." : "";
  licenseMsg.style.color = "#34d399";
  if (window.VELA_LICENSE) window.VELA_LICENSE.wireCheckoutButton(document.getElementById("buy-link"));
  proModal.hidden = false;
};

document.getElementById("btn-pro").addEventListener("click", openModal);
document.getElementById("btn-code-unlock").addEventListener("click", openModal);
document.getElementById("modal-close").addEventListener("click", () => { proModal.hidden = true; });
proModal.addEventListener("click", (e) => { if (e.target === proModal) proModal.hidden = true; });

document.getElementById("btn-activate").addEventListener("click", () => {
  const val = licenseInput.value.trim().toUpperCase();
  if (window.VELA_LICENSE && window.VELA_LICENSE.activate(val)) {
    licenseMsg.style.color = "#34d399";
    licenseMsg.textContent = "Pro unlocked across MarkPrint Studio, SlideSnap, EnvGuard & HookLab!";
    render();
  } else {
    licenseMsg.style.color = "#f87171";
    licenseMsg.textContent = "Invalid key checksum. Expected VELA-PRO-XXXX-XXXX-XXXX.";
  }
});

secretEl.value = DEMO_SECRET;
tsEl.value = String(Math.floor(Date.now() / 1000));
payloadEl.value = DEFAULT_PAYLOAD;
render();
