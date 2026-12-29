import { BlockList, isIP } from "node:net";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const MAX_BATCH = 8;
const MAX_CACHE_ENTRIES = 512;
const CACHE_MS = 12 * 60 * 60 * 1000;
const RETRY_DELAY_MS = 60 * 1000;
const cache = new Map();
let retryAfter = 0;

const excluded = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 3],
]) {
  excluded.addSubnet(address, prefix);
}
excluded.addSubnet("2001:db8::", 32, "ipv6");
excluded.addSubnet("3fff::", 20, "ipv6");
const globalIPv6 = new BlockList();
globalIPv6.addSubnet("2000::", 3, "ipv6");

function publicIp(value) {
  if (typeof value !== "string" || value.length > 45 || value.includes("%")) return null;
  const version = isIP(value);
  if (version === 4 && !excluded.check(value)) return value;
  if (version === 6 && globalIPv6.check(value, "ipv6") && !excluded.check(value, "ipv6")) {
    return new URL(`http://[${value}]/`).hostname.slice(1, -1);
  }
  return null;
}

function networkType(detections) {
  if (detections?.vpn === true || detections?.proxy === true) return "vpnProxy";
  if (detections?.hosting === true) return "hosting";
  if (detections?.vpn === false && detections.proxy === false && detections.hosting === false) {
    return "unflagged";
  }
  return "unknown";
}

async function lookupNetworks(addresses) {
  const now = Date.now();
  const results = new Map();
  const missing = addresses.filter((ip) => {
    const hit = cache.get(ip);
    if (!hit || hit.expiresAt <= now) return true;
    results.set(ip, hit.type);
    return false;
  });

  if (missing.length && now >= retryAfter) {
    try {
      const url = new URL(`https://proxycheck.io/v3/${missing.join(",")}`);
      url.searchParams.set("tag", "0");
      const key = process.env.PROXYCHECK_API_KEY?.trim();
      if (key) url.searchParams.set("key", key);
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("Network lookup unavailable");
      const payload = await response.json();
      if (payload?.status !== "ok" && payload?.status !== "warning") {
        throw new Error("Network lookup unavailable");
      }
      const entries = new Map(Object.entries(payload).map(([ip, data]) => [publicIp(ip), data]));

      for (const ip of missing) {
        const entry = entries.get(ip);
        if (!entry) continue;
        const type = networkType(entry.detections);
        results.set(ip, type);
        if (type === "unknown") continue;
        cache.delete(ip);
        cache.set(ip, { type, expiresAt: Date.now() + CACHE_MS });
        if (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
      }
    } catch {
      retryAfter = Date.now() + RETRY_DELAY_MS;
    }
  }
  return results;
}

function adminAuth() {
  const {
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_CLIENT_EMAIL: clientEmail,
    FIREBASE_PRIVATE_KEY: privateKey,
  } = process.env;

  return getAuth(getApps().length ? getApp() : initializeApp({
    credential: cert({ projectId, clientEmail, privateKey: privateKey?.replace(/\\n/g, "\n") }),
  }));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { authorization, "content-type": contentType, host, origin } = req.headers;
  if (origin && origin !== `https://${host}` &&
      !(process.env.NODE_ENV === "development" && origin === `http://${host}`)) {
    return res.status(403).json({ error: "Invalid request origin" });
  }
  const token = typeof authorization === "string" && /^Bearer (\S+)$/.exec(authorization)?.[1];
  if (!token) return res.status(401).json({ error: "Authentication required" });

  let identity;
  try {
    identity = await adminAuth().verifyIdToken(token, true);
  } catch {
    return res.status(401).json({ error: "Authentication failed" });
  }
  const adminUid = process.env.ADMIN_UID;
  if (!adminUid || identity.uid !== adminUid || identity.firebase?.sign_in_provider !== "custom") {
    return res.status(403).json({ error: "Dashboard administrator access required" });
  }

  if (typeof contentType !== "string" || contentType.split(";")[0].trim() !== "application/json") {
    return res.status(415).json({ error: "JSON body required" });
  }
  let body = req.body;
  if (typeof body === "string") {
    if (body.length > 1024) return res.status(413).json({ error: "Payload too large" });
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
  }
  const ips = body?.ips;
  if (!Array.isArray(ips) || ips.length < 1 || ips.length > MAX_BATCH ||
      ips.some((ip) => typeof ip !== "string" || ip.length > 45)) {
    return res.status(400).json({ error: "Invalid IP batch" });
  }

  const normalized = ips.map(publicIp);
  const results = await lookupNetworks([...new Set(normalized.filter(Boolean))]);
  return res.status(200).json({
    networks: normalized.map((ip) => results.get(ip) ?? "unknown"),
    deferred: normalized.some((ip) => ip && !results.has(ip)),
  });
}
