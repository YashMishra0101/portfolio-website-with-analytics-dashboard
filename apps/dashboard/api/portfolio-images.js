import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { v2 as cloudinary } from "cloudinary";
import { MEDIA_COLLECTION, MEDIA_ID, referencedImageIds } from "../src/utils/portfolioImages.js";

const PREVIEW_LIMIT = 2 * 1024 * 1024;
const MAX_SELECTION_BYTES = 8192;
const CLOUDINARY_BATCH_SIZE = 10;

function firebaseApp() {
  const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: privateKey } = process.env;
  return getApps().length ? getApp() : initializeApp({
    credential: cert({ projectId, clientEmail, privateKey: privateKey?.replace(/\\n/g, "\n") }),
  });
}

function configureCloudinary() {
  const credentials = new URL(process.env.CLOUDINARY_URL);
  if (credentials.protocol !== "cloudinary:" || !/^[a-z0-9_-]+$/i.test(credentials.hostname) ||
      !credentials.username || !credentials.password) throw new Error("Invalid Cloudinary configuration");
  cloudinary.config({
    cloud_name: credentials.hostname,
    api_key: decodeURIComponent(credentials.username),
    api_secret: decodeURIComponent(credentials.password),
    secure: true,
  });
}

function json(res, status, value) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  const limit = MAX_SELECTION_BYTES;
  if (Number(req.headers["content-length"]) > limit) return null;
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let body = req.body;
  if (body == null) {
    const chunks = [];
    let length = 0;
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > limit) { req.resume(); return null; }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
  }
  if (body.length > limit) return null;
  return JSON.parse(String(body));
}

function isAuthenticatedImage(asset) {
  return typeof asset?.asset_id === "string" && MEDIA_ID.test(asset.asset_id)
    && typeof asset.public_id === "string" && Boolean(asset.public_id)
    && asset.type === "authenticated" && asset.resource_type === "image";
}

async function registerSelection(db, ids) {
  const assets = new Map();
  for (let index = 0; index < ids.length; index += CLOUDINARY_BATCH_SIZE) {
    const requested = ids.slice(index, index + CLOUDINARY_BATCH_SIZE);
    const { resources } = await cloudinary.api.resources_by_asset_ids(requested, { timeout: 10000 });
    for (const asset of resources ?? []) {
      if (isAuthenticatedImage(asset) && requested.includes(asset.asset_id)) assets.set(asset.asset_id, asset);
    }
  }
  if (assets.size !== ids.length) return false;

  const batch = db.batch();
  for (const [id, asset] of assets) {
    batch.set(db.collection(MEDIA_COLLECTION).doc(id), { publicId: asset.public_id, state: "ready" });
  }
  await batch.commit();
  return true;
}

async function serveImage(db, id, isAdmin, size, res) {
  const assetRef = db.collection(MEDIA_COLLECTION).doc(id);
  let snapshot;
  if (!isAdmin) {
    const [content, media] = await db.getAll(db.doc("portfolio/config"), assetRef);
    if (!referencedImageIds(content.data()).includes(id)) return json(res, 404, { error: "Image not found" });
    snapshot = media;
  } else {
    snapshot = await assetRef.get();
  }
  const asset = snapshot.data();
  if (!isAdmin && asset?.state !== "ready") return json(res, 404, { error: "Image not found" });
  configureCloudinary();
  let publicId = asset?.state === "ready" ? asset.publicId : undefined;
  if (!publicId && isAdmin) {
    const result = await cloudinary.api.resource_by_asset_id(id, { timeout: 10000 });
    if (isAuthenticatedImage(result) && result.asset_id === id) publicId = result.public_id;
  }
  if (!publicId) return json(res, 404, { error: "Image not found" });
  const source = cloudinary.url(publicId, {
    type: "authenticated", resource_type: "image", sign_url: true,
    transformation: [{ crop: "limit", width: size === "portrait" ? 640 : 1600, height: size === "portrait" ? 640 : 1200, quality: "auto:good", fetch_format: "webp" }],
  });
  if (new URL(source).origin !== "https://res.cloudinary.com") throw new Error("Unexpected image origin");
  const upstream = await fetch(source, { redirect: "error", signal: AbortSignal.timeout(9000) });
  if (!upstream.ok || upstream.headers.get("content-type")?.split(";")[0] !== "image/webp" || !upstream.body) {
    return json(res, 502, { error: "Image temporarily unavailable" });
  }
  const chunks = [];
  let length = 0;
  const reader = upstream.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > PREVIEW_LIMIT) {
      await reader.cancel();
      return json(res, 502, { error: "Image preview exceeds its size limit" });
    }
    chunks.push(value);
  }
  res.setHeader("Content-Type", "image/webp");
  res.setHeader("Cache-Control", isAdmin ? "no-store" : "public, max-age=0, s-maxage=60");
  res.end(Buffer.concat(chunks, length));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Method not allowed" });
  }
  const query = new URL(req.url, "http://localhost").searchParams;
  const id = query.get("id");
  const size = query.get("size");
  if (id !== null && !MEDIA_ID.test(id)) return json(res, 404, { error: "Image not found" });
  if (size !== null && (!id || size !== "portrait")) return json(res, 404, { error: "Image not found" });
  const token = typeof req.headers.authorization === "string" && /^Bearer (\S+)$/.exec(req.headers.authorization)?.[1];

  try {
    if (req.method === "GET" && id && !req.headers.authorization) return await serveImage(getFirestore(firebaseApp()), id, false, size, res);
    if (!token) return json(res, 401, { error: "Sign in to manage images" });
    const app = firebaseApp();
    const identity = await getAuth(app).verifyIdToken(token, true).catch(() => null);
    if (!identity) return json(res, 401, { error: "Sign in to manage images" });
    if (identity.uid !== process.env.ADMIN_UID || identity.firebase?.sign_in_provider !== "custom") {
      return json(res, 403, { error: "Dashboard administrator access required" });
    }
    const db = getFirestore(app);
    if (!process.env.CLOUDINARY_URL) return json(res, 503, { error: "Cloudinary is not connected to the dashboard yet" });
    if (req.method === "GET") {
      if (id) return await serveImage(db, id, true, size, res);
      const cursor = query.get("cursor");
      if (cursor != null && cursor.length > 2048) return json(res, 400, { error: "Invalid Cloudinary page" });
      configureCloudinary();
      const result = await cloudinary.api.resources({
        resource_type: "image", type: "authenticated", max_results: 50, next_cursor: cursor || undefined, timeout: 10000,
      });
      const images = (result.resources ?? []).filter(isAuthenticatedImage).map((asset) => ({
        id: asset.asset_id,
        name: (asset.display_name || asset.public_id.split("/").at(-1)).slice(0, 140),
      }));
      return json(res, 200, { images, cursor: result.next_cursor ?? null });
    }
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") return json(res, 415, { error: "JSON body required" });
    let body;
    try { body = await readBody(req); } catch { return json(res, 400, { error: "Invalid request body" }); }
    const ids = body?.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > 101 || ids.some((value) => typeof value !== "string" || !MEDIA_ID.test(value))) {
      return json(res, 400, { error: "Select authenticated images from Cloudinary" });
    }
    configureCloudinary();
    if (!await registerSelection(db, [...new Set(ids)])) {
      return json(res, 409, { error: "A selected image is no longer available as an authenticated Cloudinary image" });
    }
    return json(res, 200, { registered: true });
  } catch (error) {
    console.error("Portfolio media operation failed", error?.name || "Error", error?.http_code || error?.code || "");
    return json(res, 502, { error: "The Cloudinary request could not be completed. Please retry." });
  }
}
