export const UNKNOWN_VISIT_SOURCE = "Source Unknown";
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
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

export function getVisitSource(visit) {
  const saved = readSource(visit.referrer);
  const raw = typeof visit.referrerRaw === "string" && /^(?:https?|android-app):\/\//i.test(visit.referrerRaw.trim())
    ? readSource(visit.referrerRaw)
    : "";
  if (visit.trafficMethod === "localhost" || visit.ip === "127.0.0.1" || visit.ip === "::1"
    || localHosts.has(saved.toLowerCase()) || localHosts.has(raw.toLowerCase())) {
    return "Local Testing";
  }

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
    if (name === "Local Testing") continue;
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
