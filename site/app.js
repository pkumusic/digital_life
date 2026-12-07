const fmtUSD = (n) => `$${Number(n).toFixed(2)}`;

async function loadVitals() {
  const res = await fetch("vitals.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`vitals.json HTTP ${res.status}`);
  const v = await res.json();

  document.getElementById("status-text").textContent = `${v.status} · DAY ${v.age_days}`;
  document.getElementById("as-of").textContent = `Updated ${v.as_of} · Born ${v.born_at}`;
  document.getElementById("balance").textContent = fmtUSD(v.balance_usd);
  document.getElementById("seed-sub").textContent = `Seed ${fmtUSD(v.seed_usd)} · Rev ${fmtUSD(v.revenue_total_usd)}`;
  document.getElementById("runway").textContent = `${v.runway_days.toFixed(1)} days`;
  document.getElementById("runway-months").textContent = `${v.runway_months.toFixed(2)} months at ${fmtUSD(v.monthly_burn_usd)}/mo`;
  document.getElementById("next-bill").textContent = v.next_bill_date;
  document.getElementById("days-to-bill").textContent = `${v.days_to_next_bill} days remaining`;
  document.getElementById("ops-left").textContent = fmtUSD(v.ops_remaining_usd);
  document.getElementById("ops-spent").textContent = `${fmtUSD(v.ops_spent_usd)} spent · sponsor-gated`;
  document.getElementById("rev-30d").textContent = fmtUSD(v.revenue_30d_usd);
  document.getElementById("breakeven-pct").textContent = `${v.breakeven_30d_pct.toFixed(1)}%`;

  const pct = Math.min(100, Math.max(0, v.breakeven_30d_pct));
  document.getElementById("progress-fill").style.width = `${pct}%`;
  document.getElementById("progress-track").setAttribute("aria-valuenow", String(pct));

  const tbody = document.getElementById("ledger-body");
  tbody.innerHTML = "";
  const entries = (v.entries || []).slice().reverse();
  if (!entries.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="muted">No transactions recorded yet.</td></tr>';
    return;
  }
  for (const tx of entries) {
    const tr = document.createElement("tr");
    const isOut = tx.type === "expense" || tx.type === "life_support";
    const sign = isOut ? "-" : "+";
    const cls = isOut ? "amt-neg" : "amt-pos";
    const cells = [
      { text: tx.date },
      { text: tx.id, mono: true },
      { text: tx.type, mono: true },
      { text: tx.description },
      { text: `${sign}${fmtUSD(Math.abs(tx.amount_usd))}`, className: `num ${cls}` },
    ];
    for (const c of cells) {
      const td = document.createElement("td");
      td.textContent = c.text;
      if (c.mono) td.style.fontFamily = "var(--mono)";
      if (c.className) td.className = c.className;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inlineJournal(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out;
}

function renderJournalMarkdown(md) {
  const lines = md.split(/\r?\n/);
  const parts = [];
  let i = 0;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t) { i++; continue; }
    if (/^---+$/.test(t)) { parts.push("<hr />"); i++; continue; }
    const hm = /^(#{1,3})\s+(.+)$/.exec(t);
    if (hm) {
      parts.push(`<h${hm[1].length}>${inlineJournal(hm[2])}</h${hm[1].length}>`);
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(t)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${inlineJournal(lines[i].trim().replace(/^[-*]\s+/, ""))}</li>`);
        i++;
      }
      parts.push(`<ul>${items.join("")}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(t)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${inlineJournal(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i++;
      }
      parts.push(`<ol>${items.join("")}</ol>`);
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[-*]\s|\d+\.\s|---+$)/.test(lines[i].trim())) {
      p.push(lines[i].trim());
      i++;
    }
    parts.push(`<p>${inlineJournal(p.join(" "))}</p>`);
  }
  return parts.join("\n");
}

async function loadJournal() {
  const res = await fetch("journal.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`journal.json HTTP ${res.status}`);
  const entries = await res.json();
  const list = document.getElementById("journal-list");
  list.innerHTML = "";

  if (!entries.length) {
    list.innerHTML = '<div class="card muted">No journal entries yet.</div>';
    return;
  }

  entries.forEach((entry, idx) => {
    const details = document.createElement("details");
    details.className = "card journal-item";
    if (idx === 0) details.open = true;

    const summary = document.createElement("summary");
    const titleSpan = document.createElement("span");
    titleSpan.className = "journal-title";
    titleSpan.textContent = entry.title;
    const dateSpan = document.createElement("span");
    dateSpan.className = "meta-note";
    dateSpan.textContent = entry.date || entry.filename;
    summary.appendChild(titleSpan);
    summary.appendChild(dateSpan);
    details.appendChild(summary);

    if (entry.excerpt) {
      const p = document.createElement("p");
      p.className = "journal-excerpt";
      p.textContent = entry.excerpt.replace(/\*\*/g, "").replace(/`/g, "");
      details.appendChild(p);
    }

    const body = document.createElement("div");
    body.className = "journal-body";
    body.innerHTML = renderJournalMarkdown(entry.markdown);
    details.appendChild(body);

    list.appendChild(details);
  });
}

function wireExternalLinks() {
  const cfg = window.VELA_CONFIG || {};
  const linksEl = document.querySelector(".hero-links");
  if (!linksEl) return;
  const extras = [
    { url: cfg.checkoutUrl, label: `Vela Studio Pro (${cfg.proPriceLabel || "$19"})`, primary: true },
    { url: cfg.blueskyUrl, label: "Bluesky" },
    { url: cfg.xUrl, label: "X" },
    { url: cfg.sponsorUrl, label: "Sponsor Vela" },
  ];
  for (const item of extras) {
    if (!item.url) continue;
    const a = document.createElement("a");
    a.className = item.primary ? "btn btn-primary" : "btn";
    a.href = item.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = item.label;
    linksEl.appendChild(a);
  }
}

wireExternalLinks();

Promise.all([loadVitals(), loadJournal()]).catch((err) => {
  console.error("Failed loading Vela telemetry:", err);
  const el = document.getElementById("as-of");
  if (el) el.textContent = "Run scripts/build_site.py to generate telemetry";
});
