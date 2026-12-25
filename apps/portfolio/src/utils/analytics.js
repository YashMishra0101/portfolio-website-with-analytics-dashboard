import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

// All Firebase config is loaded from .env — nothing hardcoded
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase only if config is valid
export let db;
try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "your_api_key_here") {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
  } else {
    console.warn("Firebase Analytics: Missing .env config");
  }
} catch (error) {
  console.error("Firebase init error", error);
}

// Match Firestore rules max lengths so legitimate events are never rejected
const clampString = (value, maxLen, fallback = "") => {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
};

const isValidIp = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  // Accept standard IPv4 or IPv6 strings without path/query characters
  return /^[0-9a-fA-F.:]{3,45}$/.test(trimmed);
};

const createRandomId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  }
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(8);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Date.now().toString(36);
};

// Helper to get or create a persistent Visitor ID
const getVisitorId = () => {
  try {
    let vid = localStorage.getItem("p_vid");
    if (!vid || typeof vid !== "string" || vid.length > 80) {
      vid = `v_${createRandomId()}_${Date.now()}`;
      localStorage.setItem("p_vid", vid);
    }
    return clampString(vid, 80, `v_${createRandomId()}`);
  } catch {
    return clampString(`v_${createRandomId()}_${Date.now()}`, 80);
  }
};

// Helper to get IP and Geo Info with multiple fallbacks
const getGeoInfo = async () => {
  // Try primary API: ipapi.co
  try {
    const response = await fetch("https://ipapi.co/json/", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Primary API failed");
    const data = await response.json();

    // Check if we got rate limited or error
    if (data.error || data.reason) {
      console.warn("ipapi.co error:", data.reason || data.error);
      throw new Error("Rate limited or error");
    }

    if (data.city && data.country_name) {
      return {
        ip: data.ip || "unknown",
        city: data.city,
        country: data.country_name,
        countryCode: data.country_code || "UN",
        isp: data.org || "Unknown",
      };
    }
    throw new Error("Incomplete data from ipapi.co");
  } catch (e) {
    console.warn("Primary IP API failed:", e.message);

    // Fallback 1: freeipapi.com (HTTPS, no key needed)
    try {
      const response = await fetch("https://freeipapi.com/api/json/");
      if (!response.ok) throw new Error("freeipapi failed", { cause: e });
      const data = await response.json();

      if (data.cityName && data.countryName) {
        return {
          ip: data.ipAddress || "unknown",
          city: data.cityName,
          country: data.countryName,
          countryCode: data.countryCode || "UN",
          isp: data.isp || "Unknown",
        };
      }
      throw new Error("Incomplete data from freeipapi", { cause: e });
    } catch (e2) {
      console.warn("Fallback 1 (freeipapi) failed:", e2.message);

      // Fallback 2: ipwho.is (HTTPS, reliable)
      try {
        const response = await fetch("https://ipwho.is/");
        if (!response.ok) throw new Error("ipwho.is failed", { cause: e2 });
        const data = await response.json();

        if (data.success !== false && data.city && data.country) {
          return {
            ip: data.ip || "unknown",
            city: data.city,
            country: data.country,
            countryCode: data.country_code || "UN",
            isp: data.connection?.isp || "Unknown",
          };
        }
        throw new Error("Incomplete data from ipwho.is", { cause: e2 });
      } catch (e3) {
        console.warn("Fallback 2 (ipwho.is) failed:", e3.message);

        // Fallback 3: get IP via ipify, then validate before geo lookup
        try {
          const ipRes = await fetch("https://api.ipify.org?format=json");
          if (!ipRes.ok) throw new Error("ipify failed", { cause: e3 });
          const ipData = await ipRes.json();
          const ip = isValidIp(ipData.ip) ? ipData.ip.trim() : null;

          if (!ip) {
            return {
              ip: "unknown",
              city: "Unknown",
              country: "Unknown",
              countryCode: "UN",
              isp: "Unknown",
            };
          }

          const geoRes = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`);
          if (!geoRes.ok) throw new Error("ipwho.is lookup failed", { cause: e3 });
          const geoData = await geoRes.json();

          return {
            ip,
            city: geoData.city || "Unknown",
            country: geoData.country || "Unknown",
            countryCode: geoData.country_code || "UN",
            isp: geoData.connection?.isp || "Unknown",
          };
        } catch (e4) {
          console.warn("Fallback 3 failed:", e4.message);

          // Last resort: Just get IP
          try {
            const res = await fetch("https://api.ipify.org?format=json");
            if (!res.ok) throw new Error("ipify fallback failed", { cause: e4 });
            const data = await res.json();
            return {
              ip: isValidIp(data.ip) ? data.ip.trim() : "unknown",
              city: "Unknown",
              country: "Unknown",
              countryCode: "UN",
              isp: "Unknown",
            };
          } catch (e5) {
            console.error("All IP APIs failed", e5);
            return {
              ip: "unknown",
              city: "Unknown",
              country: "Unknown",
              countryCode: "UN",
              isp: "Unknown",
            };
          }
        }
      }
    }
  }
};

const getOS = () => {
  const userAgent = window.navigator.userAgent;
  let platform = "Unknown";
  if (userAgent.indexOf("Win") !== -1) platform = "Windows";
  if (userAgent.indexOf("Mac") !== -1) platform = "MacOS";
  if (userAgent.indexOf("Linux") !== -1) platform = "Linux";
  if (userAgent.indexOf("Android") !== -1) platform = "Android";
  if (userAgent.indexOf("like Mac") !== -1) platform = "iOS";
  return platform;
};

// Comprehensive Traffic Source Detection
// Priority: Localhost > UTM params > Known platforms > Parsed referrer > Direct
const getTrafficSource = () => {
  const url = new URL(window.location.href);
  const rawReferrer = (document.referrer || "").trim();
  const currentHost = url.hostname.toLowerCase();
  const sourceCacheKey = "last_attributed_source";

  const cacheSource = (payload) => {
    try {
      if (payload?.source && payload.source !== "Direct") {
        sessionStorage.setItem(sourceCacheKey, JSON.stringify(payload));
      }
    } catch {
      // Ignore sessionStorage errors (private mode, disabled storage)
    }
  };

  const getCachedSource = () => {
    try {
      const cached = sessionStorage.getItem(sourceCacheKey);
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch {
      return null;
    }
  };

  // 0. Explicit Localhost Check
  const hostname = url.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return {
      source: "Localhost",
      medium: "development",
      campaign: "none",
      raw: rawReferrer || "Direct",
      method: "localhost",
    };
  }

  // 1. Check UTM or source aliases first (most reliable - link controlled attribution)
  const utmSource = url.searchParams.get("utm_source");
  const utmMedium = url.searchParams.get("utm_medium");
  const utmCampaign = url.searchParams.get("utm_campaign");
  const sourceAlias =
    url.searchParams.get("source") ||
    url.searchParams.get("src") ||
    url.searchParams.get("ref") ||
    url.searchParams.get("from");

  if (sourceAlias) {
    const aliasPayload = {
      source: clampString(sourceAlias.toLowerCase(), 100, "Direct"),
      medium: clampString(utmMedium || "referral", 40, "referral"),
      campaign: clampString(utmCampaign || "none", 150, "none"),
      raw: clampString(rawReferrer || "Direct", 500, "Direct"),
      method: "source_param",
    };
    cacheSource(aliasPayload);
    return aliasPayload;
  }

  if (utmSource) {
    const utmPayload = {
      source: clampString(utmSource.toLowerCase(), 100, "Direct"),
      medium: clampString(utmMedium || "referral", 40, "referral"),
      campaign: clampString(utmCampaign || "none", 150, "none"),
      raw: clampString(rawReferrer || "Direct", 500, "Direct"),
      method: "utm",
    };
    cacheSource(utmPayload);
    return utmPayload;
  }

  // 2. Referrer-based platform detection
  if (rawReferrer) {
    try {
      const referrerUrl = new URL(rawReferrer);
      const referrerHost = referrerUrl.hostname.toLowerCase();

      // Internal/self navigations should not override external attribution.
      if (referrerHost === currentHost || referrerHost.endsWith("." + currentHost)) {
        const cached = getCachedSource();
        if (cached) {
          return { ...cached, method: "session_attribution" };
        }
      }

      // Known social platforms and their variations
      const knownSources = {
        "linkedin.com": { source: "LinkedIn", medium: "social" },
        "www.linkedin.com": { source: "LinkedIn", medium: "social" },
        "lnkd.in": { source: "LinkedIn", medium: "social" },
        "twitter.com": { source: "Twitter", medium: "social" },
        "www.twitter.com": { source: "Twitter", medium: "social" },
        "x.com": { source: "Twitter", medium: "social" },
        "www.x.com": { source: "Twitter", medium: "social" },
        "t.co": { source: "Twitter", medium: "social" },
        "github.com": { source: "GitHub", medium: "social" },
        "www.github.com": { source: "GitHub", medium: "social" },
        "gist.github.com": { source: "GitHub Gist", medium: "social" },
        "facebook.com": { source: "Facebook", medium: "social" },
        "www.facebook.com": { source: "Facebook", medium: "social" },
        "m.facebook.com": { source: "Facebook", medium: "social" },
        "l.facebook.com": { source: "Facebook", medium: "social" },
        "fb.me": { source: "Facebook", medium: "social" },
        "instagram.com": { source: "Instagram", medium: "social" },
        "www.instagram.com": { source: "Instagram", medium: "social" },
        "l.instagram.com": { source: "Instagram", medium: "social" },
        "reddit.com": { source: "Reddit", medium: "social" },
        "www.reddit.com": { source: "Reddit", medium: "social" },
        "old.reddit.com": { source: "Reddit", medium: "social" },
        "web.whatsapp.com": { source: "WhatsApp", medium: "social" },
        "whatsapp.com": { source: "WhatsApp", medium: "social" },
        "t.me": { source: "Telegram", medium: "social" },
        "telegram.org": { source: "Telegram", medium: "social" },
        "discord.com": { source: "Discord", medium: "social" },
        "discordapp.com": { source: "Discord", medium: "social" },
        "youtube.com": { source: "YouTube", medium: "social" },
        "www.youtube.com": { source: "YouTube", medium: "social" },
        "youtu.be": { source: "YouTube", medium: "social" },
        "google.com": { source: "Google", medium: "organic" },
        "www.google.com": { source: "Google", medium: "organic" },
        "google.co.in": { source: "Google", medium: "organic" },
        "www.google.co.in": { source: "Google", medium: "organic" },
        "bing.com": { source: "Bing", medium: "organic" },
        "www.bing.com": { source: "Bing", medium: "organic" },
        "duckduckgo.com": { source: "DuckDuckGo", medium: "organic" },
        "yahoo.com": { source: "Yahoo", medium: "organic" },
        "search.yahoo.com": { source: "Yahoo", medium: "organic" },
        "baidu.com": { source: "Baidu", medium: "organic" },
        "stackoverflow.com": { source: "StackOverflow", medium: "referral" },
        "dev.to": { source: "Dev.to", medium: "referral" },
        "medium.com": { source: "Medium", medium: "referral" },
        "hashnode.com": { source: "Hashnode", medium: "referral" },
        "producthunt.com": { source: "ProductHunt", medium: "referral" },
        "indeed.com": { source: "Indeed", medium: "referral" },
        "glassdoor.com": { source: "Glassdoor", medium: "referral" },
        "naukri.com": { source: "Naukri", medium: "referral" },
        "wellfound.com": { source: "Wellfound", medium: "referral" },
        "angel.co": { source: "AngelList", medium: "referral" },
      };

      // Check for exact match first
      if (knownSources[referrerHost]) {
        const knownPayload = {
          source: knownSources[referrerHost].source,
          medium: knownSources[referrerHost].medium,
          campaign: "none",
          raw: rawReferrer,
          method: "known_platform",
        };
        cacheSource(knownPayload);
        return knownPayload;
      }

      // Check for partial matches (handles subdomains)
      for (const [domain, info] of Object.entries(knownSources)) {
        if (referrerHost === domain || referrerHost.endsWith("." + domain)) {
          const matchedPayload = {
            source: info.source,
            medium: info.medium,
            campaign: "none",
            raw: rawReferrer,
            method: "known_platform",
          };
          cacheSource(matchedPayload);
          return matchedPayload;
        }
      }

      // Unknown referrer - extract domain name
      const domainParts = referrerHost.replace("www.", "").split(".");
      const firstPart = domainParts[0] || "Referral";
      const sourceName = firstPart.charAt(0).toUpperCase() + firstPart.slice(1);

      const parsedPayload = {
        source: clampString(sourceName, 100, "Referral"),
        medium: "referral",
        campaign: "none",
        raw: clampString(rawReferrer, 500, "Direct"),
        method: "parsed_referrer",
      };
      cacheSource(parsedPayload);
      return parsedPayload;
    } catch {
      // Invalid referrer URL - treat as the raw string
      const rawPayload = {
        source: clampString(rawReferrer, 50, "Direct"),
        medium: "referral",
        campaign: "none",
        raw: clampString(rawReferrer, 500, "Direct"),
        method: "raw_referrer",
      };
      cacheSource(rawPayload);
      return rawPayload;
    }
  }

  // 3. Infer from known click identifiers when referrer is missing.
  if (url.searchParams.has("twclid")) {
    const twclidPayload = { source: "Twitter", medium: "social", campaign: "none", raw: "Direct", method: "click_id" };
    cacheSource(twclidPayload);
    return twclidPayload;
  }
  if (url.searchParams.has("li_fat_id") || url.searchParams.has("li_click_id")) {
    const linkedinPayload = { source: "LinkedIn", medium: "social", campaign: "none", raw: "Direct", method: "click_id" };
    cacheSource(linkedinPayload);
    return linkedinPayload;
  }
  if (url.searchParams.has("fbclid")) {
    const facebookPayload = { source: "Facebook", medium: "social", campaign: "none", raw: "Direct", method: "click_id" };
    cacheSource(facebookPayload);
    return facebookPayload;
  }

  // 4. Check for in-app browsers (these often don't send referrer)
  const ua = navigator.userAgent.toLowerCase();

  if (ua.includes("linkedin")) {
    const linkedinPayload = { source: "LinkedIn", medium: "social", campaign: "none", raw: "Direct", method: "user_agent" };
    cacheSource(linkedinPayload);
    return linkedinPayload;
  }
  if (ua.includes("twitter") || ua.includes(" x/")) {
    const twitterPayload = { source: "Twitter", medium: "social", campaign: "none", raw: "Direct", method: "user_agent" };
    cacheSource(twitterPayload);
    return twitterPayload;
  }
  if (ua.includes("instagram")) {
    const instagramPayload = { source: "Instagram", medium: "social", campaign: "none", raw: "Direct", method: "user_agent" };
    cacheSource(instagramPayload);
    return instagramPayload;
  }
  if (ua.includes("fban") || ua.includes("fbav")) {
    const facebookPayload = { source: "Facebook", medium: "social", campaign: "none", raw: "Direct", method: "user_agent" };
    cacheSource(facebookPayload);
    return facebookPayload;
  }

  // 5. Use session attribution to prevent false "Direct" on subsequent same-session pages/reloads.
  const cached = getCachedSource();
  if (cached) {
    return { ...cached, method: "session_attribution" };
  }

  // 6. No source detected - truly Direct traffic
  return {
    source: "Direct",
    medium: "none",
    campaign: "none",
    raw: "Direct",
    method: "direct",
  };
};

export const logVisit = async () => {
  if (!db) return;

  // Deduplication: Prevent logging the same visit multiple times within 5 seconds
  // This handles React StrictMode double-calling in development
  const lastVisitKey = "last_visit_logged";
  const now = Date.now();
  try {
    const lastVisitTime = sessionStorage.getItem(lastVisitKey);
    if (lastVisitTime && now - parseInt(lastVisitTime, 10) < 5000) {
      return;
    }
    sessionStorage.setItem(lastVisitKey, now.toString());
  } catch {
    // Continue without deduplication if sessionStorage is unavailable
  }

  const visitorId = getVisitorId();
  const geo = await getGeoInfo();
  const os = getOS();
  const userAgent = navigator.userAgent || "";
  const screenRes = `${window.screen.width}x${window.screen.height}`;

  // Get traffic source with comprehensive detection
  const trafficSource = getTrafficSource();

  // Build strict schema-matching payload (matches firestore.rules isValidVisit)
  const visitData = {
    visitorId: clampString(visitorId, 80, `v_${createRandomId()}`),
    timestamp: serverTimestamp(),
    ip: clampString(geo.ip, 64, "unknown"),
    city: clampString(geo.city, 100, "Unknown"),
    country: clampString(geo.country, 100, "Unknown"),
    countryCode: clampString(geo.countryCode, 10, "UN"),
    isp: clampString(geo.isp, 150, "Unknown"),
    os: clampString(os, 50, "Unknown"),
    userAgent: clampString(userAgent, 512, "unknown"),
    screenRes: clampString(screenRes, 32, "unknown"),
    referrer: clampString(trafficSource.source, 100, "Direct"),
    referrerRaw: clampString(trafficSource.raw, 500, "Direct"),
    trafficMedium: clampString(trafficSource.medium, 40, "none"),
    trafficCampaign: clampString(trafficSource.campaign, 150, "none"),
    trafficMethod: clampString(trafficSource.method, 40, "direct"),
    page: clampString(window.location.pathname || "/", 300, "/"),
    sessionStart: now,
    type: "visit",
  };

  try {
    await addDoc(collection(db, "visits"), visitData);
  } catch (error) {
    console.error("Analytics: Failed to log visit", error?.code || error?.message || error);
  }
};
