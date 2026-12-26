const AUTOMATION_WINDOW_GLOBALS = [
  "__playwright__binding__",
  "__pwInitScripts",
  "_phantom",
  "callPhantom",
  "__nightmare",
  "domAutomation",
  "domAutomationController",
  "_selenium",
  "Cypress",
  "__webdriver_evaluate",
  "__selenium_evaluate",
  "__driver_evaluate",
  "__webdriver_unwrapped",
];

const SOFTWARE_WEBGL_RE = /swiftshader|llvmpipe|software rasterizer|mesa offscreen/i;
const HEADLESS_BRAND_RE = /headlesschrome|lighthouse/i;
const MOBILE_UA_RE = /android|iphone|ipad|ipod|mobile/i;
const DESKTOP_PLUGIN_BROWSER_RE = /\b(?:chrome|chromium|edg|firefox|opr)\/\d/i;
const CDC_KEY_RE = /^\$(?:cdc|wdc)_/;

function hasSoftwareWebGL() {
  let gl = null;
  try {
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return false;
    }
    const canvas = document.createElement("canvas");
    gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
    if (!debugExt) return false;
    const renderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
    return typeof renderer === "string" && SOFTWARE_WEBGL_RE.test(renderer);
  } catch {
    return false;
  } finally {
    try {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Ignore cleanup errors from restricted contexts.
    }
  }
}

export function detectAutomationSignals() {
  const definite = [];
  const suspicious = [];
  const win = typeof window !== "undefined" ? window : null;
  const nav = typeof navigator !== "undefined" ? navigator : null;
  const doc = typeof document !== "undefined" ? document : null;
  const ua = typeof nav?.userAgent === "string" ? nav.userAgent : "";

  try {
    if (nav?.webdriver === true) {
      definite.push("webdriver");
    }
  } catch {
    // Ignore restricted navigator access.
  }

  try {
    if (win && AUTOMATION_WINDOW_GLOBALS.some((key) => key in win && win[key] !== undefined)) {
      definite.push("auto-global");
    }
  } catch {
    // Ignore cross-origin or restricted window property access.
  }

  try {
    if (
      doc &&
      ("$cdc_asdjflasutopfhvcZLmcfl_" in doc ||
        Object.keys(doc).some((key) => CDC_KEY_RE.test(key)))
    ) {
      definite.push("cdc-marker");
    }
  } catch {
    // Ignore restricted document access.
  }

  try {
    const brands = nav?.userAgentData?.brands;
    if (
      Array.isArray(brands) &&
      brands.some((entry) => typeof entry?.brand === "string" && HEADLESS_BRAND_RE.test(entry.brand))
    ) {
      definite.push("headless-brand");
    }
  } catch {
    // Ignore unsupported userAgentData access.
  }

  try {
    const width = win?.screen?.width;
    const height = win?.screen?.height;
    if (typeof width === "number" && typeof height === "number" && (width === 0 || height === 0)) {
      definite.push("zero-screen");
    }
  } catch {
    // Ignore restricted screen access.
  }

  // Suspicious signals require 2+ together to avoid flagging real privacy/VM users.
  try {
    if (nav && (!Array.isArray(nav.languages) || nav.languages.length === 0)) {
      suspicious.push("no-languages");
    }
  } catch {
    // Ignore restricted languages access.
  }

  try {
    if (
      nav &&
      !MOBILE_UA_RE.test(ua) &&
      DESKTOP_PLUGIN_BROWSER_RE.test(ua) &&
      !nav.brave &&
      nav.plugins &&
      nav.plugins.length === 0
    ) {
      suspicious.push("no-plugins");
    }
  } catch {
    // Ignore restricted plugins access.
  }

  try {
    if (
      win &&
      doc?.visibilityState === "visible" &&
      win.outerWidth === 0 &&
      win.outerHeight === 0
    ) {
      suspicious.push("zero-outer");
    }
  } catch {
    // Ignore restricted window dimension access.
  }

  if (hasSoftwareWebGL()) {
    suspicious.push("software-webgl");
  }

  if (definite.length > 0) {
    return [...definite, ...suspicious];
  }
  return suspicious.length >= 2 ? suspicious : [];
}

export function appendBotSignals(userAgent, signals, maxLen = 512) {
  const base = typeof userAgent === "string" && userAgent.length > 0 ? userAgent : "unknown";
  if (!Array.isArray(signals) || signals.length === 0) {
    return base.slice(0, maxLen);
  }
  const unique = [...new Set(signals)].filter(
    (signal) => typeof signal === "string" && /^[a-z0-9-]+$/.test(signal)
  );
  if (unique.length === 0) {
    return base.slice(0, maxLen);
  }

  let marker = ` [BotSignals:${unique.join(",")}]`;
  if (marker.length >= maxLen) {
    const prefix = " [BotSignals:";
    const budget = Math.max(0, maxLen - prefix.length - 1);
    const trimmed = unique.join(",").slice(0, budget).replace(/,+$/, "");
    marker = trimmed ? `${prefix}${trimmed}]` : "";
  }
  if (!marker) {
    return base.slice(0, maxLen);
  }
  const baseBudget = Math.max(0, maxLen - marker.length);
  return `${base.slice(0, baseBudget)}${marker}`;
}
