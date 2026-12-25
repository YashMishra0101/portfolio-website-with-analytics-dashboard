import crypto from "node:crypto";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const MAX_KEY_LENGTH = 256;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const FAIL_DELAY_MS = 400;

// Best-effort per-instance rate limiter (resets on cold start).
const attemptStore = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clampString(value, maxLen, fallback = "") {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return clampString(forwarded.split(",")[0].trim(), 64, "unknown");
  }
  return clampString(req.socket?.remoteAddress || "unknown", 64, "unknown");
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = req.headers.host;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function timingSafeKeyEquals(provided, expected) {
  const expectedDigest = crypto.createHash("sha256").update(expected, "utf8").digest();
  const providedDigest = crypto.createHash("sha256").update(provided, "utf8").digest();
  return crypto.timingSafeEqual(expectedDigest, providedDigest);
}

function getRateLimitKey(uid, ip) {
  return `${uid}:${ip}`;
}

function checkRateLimit(key, now) {
  const entry = attemptStore.get(key);
  if (!entry) return { limited: false, remaining: MAX_ATTEMPTS };
  if (now - entry.windowStart >= WINDOW_MS) {
    attemptStore.delete(key);
    return { limited: false, remaining: MAX_ATTEMPTS };
  }
  const remaining = Math.max(0, MAX_ATTEMPTS - entry.count);
  return { limited: entry.count >= MAX_ATTEMPTS, remaining };
}

function recordFailure(key, now) {
  const entry = attemptStore.get(key);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    attemptStore.set(key, { count: 1, windowStart: now });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

function getAdminServices() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    throw new Error("Missing Firebase Admin credentials");
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });

  return {
    adminAuth: getAuth(app),
    adminDb: getFirestore(app),
  };
}

function sendJson(res, status, payload) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(status).json(payload);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  if (!isSameOrigin(req)) {
    return sendJson(res, 403, { error: "Invalid request origin" });
  }

  const adminSecurityKey = process.env.ADMIN_SECURITY_KEY;
  const adminUid = process.env.ADMIN_UID;
  if (!adminSecurityKey || !adminUid) {
    return sendJson(res, 500, { error: "Security verification is not configured." });
  }

  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return sendJson(res, 401, { error: "Authentication required." });
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const body = typeof req.body === "string" ? safeJsonParse(req.body) : req.body;
  const providedKey = typeof body?.securityKey === "string" ? body.securityKey : "";
  if (!providedKey || providedKey.length > MAX_KEY_LENGTH) {
    return sendJson(res, 400, { error: "Invalid security key format." });
  }

  let adminAuth;
  let adminDb;
  try {
    ({ adminAuth, adminDb } = getAdminServices());
  } catch {
    return sendJson(res, 500, { error: "Security verification is not configured." });
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken, true);
  } catch {
    return sendJson(res, 401, { error: "Invalid or expired session." });
  }

  if (
    decoded.uid !== adminUid ||
    decoded.firebase?.sign_in_provider !== "password"
  ) {
    return sendJson(res, 403, { error: "Access denied." });
  }

  const ip = getClientIp(req);
  const now = Date.now();
  const limitKey = getRateLimitKey(decoded.uid, ip);
  const limitState = checkRateLimit(limitKey, now);
  if (limitState.limited) {
    return sendJson(res, 429, { error: "Too many failed attempts. Please try again later." });
  }

  if (!timingSafeKeyEquals(providedKey, adminSecurityKey)) {
    const failedCount = recordFailure(limitKey, now);
    await sleep(FAIL_DELAY_MS);

    // Log failed attempts server-side so unverified clients cannot suppress audit logs.
    try {
      const meta = body?.meta && typeof body.meta === "object" ? body.meta : {};
      await adminDb.collection("admin_logs").add({
        action: "LOGIN",
        status: "FAILED - SECURITY KEY",
        role: "admin",
        userId: clampString(decoded.email || meta.userId || "admin", 200, "admin"),
        ip: clampString(meta.ip || ip, 64, "unknown"),
        city: clampString(meta.city || "Unknown", 100, "Unknown"),
        country: clampString(meta.country || "Unknown", 100, "Unknown"),
        location: null,
        device: {
          type: clampString(meta.deviceType || "desktop", 32, "desktop"),
          os: clampString(meta.os || "Unknown OS", 64, "Unknown OS"),
          browser: clampString(meta.browser || "Unknown Browser", 64, "Unknown Browser"),
          model: clampString(meta.model || "PC/Mac", 64, "PC/Mac"),
        },
        userAgent: clampString(req.headers["user-agent"] || "", 512, "unknown"),
        timestamp: FieldValue.serverTimestamp(),
      });
    } catch {
      // Do not break auth response if audit log write fails.
    }

    const remaining = Math.max(0, MAX_ATTEMPTS - failedCount);
    return sendJson(res, 401, {
      error:
        remaining > 0
          ? `Invalid Security Key. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many failed attempts. Session terminated.",
      attemptsRemaining: remaining,
    });
  }

  attemptStore.delete(limitKey);

  try {
    // Issue a custom token so Firebase sets sign_in_provider == 'custom'
    // across the full session (including automatic 1-hour ID token refreshes).
    const customToken = await adminAuth.createCustomToken(decoded.uid);
    return sendJson(res, 200, { customToken });
  } catch {
    return sendJson(res, 500, { error: "Failed to complete verification." });
  }
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
