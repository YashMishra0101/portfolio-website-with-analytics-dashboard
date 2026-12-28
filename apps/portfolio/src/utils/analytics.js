import { getTrafficSource } from "./trafficSource";
import { detectAutomationSignals, appendBotSignals } from "./botSignals";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  doc,
  onSnapshot,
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
let db;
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

export function subscribeToPortfolioConfig(onConfig, onError) {
  if (!db) return;

  return onSnapshot(
    doc(db, "portfolio", "config"),
    (snapshot) => onConfig(snapshot.exists() ? snapshot.data() : null),
    onError
  );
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
  const botSignals = detectAutomationSignals();
  const trackedUserAgent = appendBotSignals(userAgent, botSignals, 512);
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
    userAgent: clampString(trackedUserAgent, 512, "unknown"),
    screenRes: clampString(screenRes, 32, "unknown"),
    referrer: clampString(trafficSource.source, 100, "Source Unknown"),
    referrerRaw: clampString(trafficSource.raw, 500, "Source Unknown"),
    trafficMedium: clampString(trafficSource.medium, 40, "none"),
    trafficCampaign: clampString(trafficSource.campaign, 150, "none"),
    trafficMethod: clampString(trafficSource.method, 40, "unattributed"),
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
