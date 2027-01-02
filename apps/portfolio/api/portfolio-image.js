import process from "node:process";
import { buffer } from "node:stream/consumers";

export async function servePortfolioImage(req, res, dashboardOrigin = process.env.MEDIA_DASHBOARD_ORIGIN) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.statusCode = 405;
    return res.end();
  }
  const query = new URL(req.url, "http://localhost").searchParams;
  const id = query.get("id");
  const size = query.get("size");
  if (!id || !/^[a-f0-9]{32}$/.test(id) || (size !== null && size !== "portrait")) {
    res.statusCode = 404;
    return res.end();
  }
  try {
    const upstream = new URL("/api/portfolio-images", dashboardOrigin);
    upstream.searchParams.set("id", id);
    if (size) upstream.searchParams.set("size", size);
    const response = await fetch(upstream, { redirect: "error", signal: AbortSignal.timeout(12000) });
    if (response.status === 404) {
      res.statusCode = 404;
      return res.end();
    }
    if (!response.ok || response.headers.get("content-type") !== "image/webp") throw new Error("Preview unavailable");
    const preview = await buffer(response.body);
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Cache-Control", "public, max-age=60");
    res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
    return res.end(preview);
  } catch {
    res.statusCode = 502;
    return res.end();
  }
}

export default function handler(req, res) {
  return servePortfolioImage(req, res);
}
