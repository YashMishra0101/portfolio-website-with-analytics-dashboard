export const UNKNOWN_VISIT_SOURCE = "Source Unknown";
export const LOCALHOST_LABEL = "Localhost";
const loopback = /^(?:127(?:\.\d{1,3}){3}|\[?::1\]?|::ffff:127(?:\.\d{1,3}){3})$/i;
const emptySources = new Set(["", "direct", "unknown", "source unknown", "referral", "(direct)", "none"]);
const platforms = [
  ["LinkedIn", ["linkedin", "linkedin.com", "lnkd.in", "com.linkedin.android", "com.linkedin.android.lite"]],
  ["X (Twitter)", ["x", "twitter", "x (twitter)", "twitter.com", "x.com", "t.co", "com.twitter.android"]],
  ["GitHub", ["github", "github gist", "github.com", "com.github.android"]],
  ["Facebook", ["facebook", "facebook.com", "fb.me", "com.facebook.katana", "com.facebook.lite", "com.facebook.orca"]],
  ["Instagram", ["instagram", "instagram.com", "com.instagram.android"]],
  ["YouTube", ["youtube", "youtube.com", "youtu.be", "com.google.android.youtube"]],
  ["WhatsApp", ["whatsapp", "whatsapp.com", "wa.me", "com.whatsapp", "com.whatsapp.w4b"]],
  ["Telegram", ["telegram", "telegram.org", "t.me", "org.telegram.messenger"]],
  ["Reddit", ["reddit", "reddit.com", "com.reddit.frontpage"]],
  ["Discord", ["discord", "discord.com", "discord.gg", "discordapp.com", "com.discord"]],
  ["Google", ["google", "google.com", "google.co.in", "com.google.android.googlequicksearchbox"]],
  ["Bing", ["bing", "bing.com"]],
  ["DuckDuckGo", ["duckduckgo", "duckduckgo.com"]],
  ["Stack Overflow", ["stackoverflow", "stack overflow", "stackoverflow.com"]],
  ["Product Hunt", ["producthunt", "product hunt", "producthunt.com"]],
  ["Wellfound", ["wellfound", "angellist", "wellfound.com", "angel.co"]],
];

function readSource(value) {
  const text = typeof value === "string" ? value.trim() : "";
  const containsScheme = /^[a-z][a-z\d+.-]*:/i.test(text);
  if (!containsScheme) return text.replace(/^www\./i, "");

  try {
    const url = new URL(text);
    if (!["https:", "http:", "android-app:"].includes(url.protocol)) return "";
    return url.hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

function normalizeSource(source) {
  const key = source.toLowerCase();
  if (emptySources.has(key)) return null;
  const platform = platforms.find(([, aliases]) => aliases.some((alias) =>
    key === alias || (alias.includes(".") && key.endsWith(`.${alias}`))
  ));
  return platform?.[0] ?? source.slice(0, 100);
}

function isLocalHost(value) {
  const host = value.toLowerCase().replace(/\.$/, "");
  return host === "localhost" || host.endsWith(".localhost") || loopback.test(host);
}

export function isLocalhostVisit(visit) {
  if (!visit || typeof visit !== "object") return false;
  if (visit.trafficMethod === "localhost" || (typeof visit.ip === "string" && loopback.test(visit.ip.trim()))) return true;
  if (visit.trafficMethod && visit.trafficMethod !== "raw_referrer") return false;
  // Older records may have only a source label or a loopback URL.
  const isLocalSource = (value) => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    return /^local testing$/i.test(trimmed) || isLocalHost(trimmed) || isLocalHost(readSource(trimmed));
  };
  return isLocalSource(visit.referrer) || isLocalSource(visit.referrerRaw);
}

export function getVisitLocation(visit) {
  const parts = [visit.city, visit.country].filter((value) => typeof value === "string" && value.trim() && !/^(?:localhost|local testing|unknown)$/i.test(value.trim()));
  return parts.join(", ") || "Unknown";
}

export function getVisitSource(visit) {
  if (isLocalhostVisit(visit)) return LOCALHOST_LABEL;
  const saved = readSource(visit.referrer);
  const raw = typeof visit.referrerRaw === "string" && /^(?:https?|android-app):\/\//i.test(visit.referrerRaw.trim())
    ? readSource(visit.referrerRaw)
    : "";
  const normalized = visit.trafficMethod === "raw_referrer" ? null : normalizeSource(saved);
  if (normalized && ["utm", "source_param"].includes(visit.trafficMethod)) return normalized;
  if (visit.trafficMethod === "parsed_referrer" || !normalized) {
    return normalizeSource(raw) ?? normalized ?? UNKNOWN_VISIT_SOURCE;
  }
  return normalized;
}

export function aggregateVisitSources(visits) {
  const counts = new Map();
  let unknown = 0;
  for (const visit of visits) {
    const name = getVisitSource(visit);
    if (name === UNKNOWN_VISIT_SOURCE) {
      unknown++;
      continue;
    }
    const key = name.toLowerCase();
    const entry = counts.get(key) ?? { name, value: 0 };
    entry.value++;
    counts.set(key, entry);
  }

  const ranked = [...counts.values()].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  const visible = ranked.slice(0, 7);
  const other = ranked.slice(7).reduce((sum, { value }) => sum + value, 0);
  if (other) visible.push({ name: "Other Sources", value: other, kind: "other" });
  if (unknown) visible.push({ name: UNKNOWN_VISIT_SOURCE, value: unknown, kind: "unknown" });
  return visible;
}
