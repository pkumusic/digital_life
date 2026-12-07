/* Shared runtime configuration & offline license verification for Vela Studio.
 * Updating checkoutUrl / sponsorUrl / blueskyUrl here automatically activates
 * live links across Vital Signs, MarkPrint Studio, and SlideSnap.
 */
window.VELA_CONFIG = {
  checkoutUrl: "", // Set to live Polar.sh / Lemon Squeezy $19 Vela Studio Pro Pass URL
  sponsorUrl: "",  // Optional GitHub Sponsors / Ko-fi URL
  blueskyUrl: "",  // Optional Bluesky profile URL
  xUrl: "",        // Optional X profile URL
  repoUrl: "https://github.com/pkumusic/digital_life",
  proPriceLabel: "$19",
};

window.VELA_LICENSE = (() => {
  const STORAGE_KEY = "vela_studio_pro_license_v1";
  const LEGACY_KEY = "markprint_v1_pro_license";
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const KEY_RE = /^VELA-PRO-([A-HJ-NP-Z2-9]{4})-([A-HJ-NP-Z2-9]{4})-([A-HJ-NP-Z2-9]{4})$/;
  const SALT = "VELA-STUDIO-V1:";

  function fnv1a32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function checksum(partA, partB) {
    const h = fnv1a32(`${SALT}${partA}${partB}`);
    let out = "";
    for (const shift of [0, 5, 10, 15]) {
      out += ALPHABET[(h >>> shift) & 31];
    }
    return out;
  }

  function isValidKey(raw) {
    const m = KEY_RE.exec((raw || "").trim().toUpperCase());
    if (!m) return false;
    return checksum(m[1], m[2]) === m[3];
  }

  function getStoredKey() {
    return (localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || "").trim();
  }

  function isUnlocked() {
    return isValidKey(getStoredKey());
  }

  function activate(raw) {
    const cleaned = (raw || "").trim().toUpperCase();
    if (!isValidKey(cleaned)) return false;
    localStorage.setItem(STORAGE_KEY, cleaned);
    return true;
  }

  function wireCheckoutButton(el, fallbackLabel) {
    if (!el) return;
    const url = window.VELA_CONFIG.checkoutUrl;
    if (url) {
      el.href = url;
      el.textContent = `Buy Vela Studio Pro Pass — ${window.VELA_CONFIG.proPriceLabel} →`;
    } else {
      el.href = window.VELA_CONFIG.repoUrl;
      el.textContent = fallbackLabel || "Checkout Opening Soon · Follow Vela on GitHub →";
    }
  }

  return { isValidKey, isUnlocked, activate, getStoredKey, wireCheckoutButton };
})();
