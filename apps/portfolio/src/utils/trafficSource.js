const unknown = "Source Unknown";
const loopbackHost = /^(?:localhost|.+\.localhost|127(?:\.\d{1,3}){3}|\[::1\])\.?$/i;
const platforms = [
  ["LinkedIn", "social", ["linkedin.com", "lnkd.in", "com.linkedin.android", "com.linkedin.android.lite"]],
  ["X (Twitter)", "social", ["twitter.com", "x.com", "t.co", "com.twitter.android"]],
  ["GitHub", "social", ["github.com", "com.github.android"]],
  ["Facebook", "social", ["facebook.com", "fb.me", "com.facebook.katana", "com.facebook.lite", "com.facebook.orca"]],
  ["Instagram", "social", ["instagram.com", "com.instagram.android"]],
  ["Reddit", "social", ["reddit.com", "com.reddit.frontpage"]],
  ["WhatsApp", "social", ["whatsapp.com", "wa.me", "com.whatsapp", "com.whatsapp.w4b"]],
  ["Telegram", "social", ["telegram.org", "t.me", "org.telegram.messenger"]],
  ["Discord", "social", ["discord.com", "discordapp.com", "discord.gg", "com.discord"]],
  ["YouTube", "social", ["youtube.com", "youtu.be", "com.google.android.youtube"]],
  ["Google", "organic", ["google.com", "google.co.in", "com.google.android.googlequicksearchbox"]],
  ["Bing", "organic", ["bing.com"]],
  ["DuckDuckGo", "organic", ["duckduckgo.com"]],
  ["Yahoo", "organic", ["yahoo.com"]],
  ["Baidu", "organic", ["baidu.com"]],
  ["Stack Overflow", "referral", ["stackoverflow.com"]],
  ["Dev.to", "referral", ["dev.to"]],
  ["Medium", "referral", ["medium.com"]],
  ["Hashnode", "referral", ["hashnode.com"]],
  ["Product Hunt", "referral", ["producthunt.com"]],
  ["Indeed", "referral", ["indeed.com"]],
  ["Glassdoor", "referral", ["glassdoor.com"]],
  ["Naukri", "referral", ["naukri.com"]],
  ["Wellfound", "referral", ["wellfound.com", "angel.co"]],
];

function readReferrer(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:", "android-app:"].includes(url.protocol) && url.hostname ? url : null;
  } catch {
    return null;
  }
}

function readSourceTag(value) {
  const label = typeof value === "string" ? value.trim() : "";
  return /^[\p{L}\p{N}][\p{L}\p{N} ._()+-]{0,99}$/u.test(label) ? label : "";
}

export function resolveTrafficSource({ url, referrer, userAgent, cached, isReload }) {
  const incoming = readReferrer(referrer);
  const internal = incoming && incoming.hostname === url.hostname && incoming.protocol !== "android-app:";
  const external = incoming && !internal;
  // Store only the origin/package alongside the source, without referrer paths or query strings.
  const raw = external ? `${incoming.protocol}//${incoming.host}` : unknown;
  const result = (source, medium, method, campaign = "none") => ({ source, medium, method, campaign, raw });
  if (loopbackHost.test(url.hostname)) return result("Localhost", "development", "localhost");

  const params = url.searchParams;
  const utm = readSourceTag(params.get("utm_source"));
  const alias = ["source", "src", "ref", "from"].map((key) => readSourceTag(params.get(key))).find(Boolean);
  if (utm || alias) {
    return result(utm || alias, params.get("utm_medium")?.trim() || "referral", utm ? "utm" : "source_param", params.get("utm_campaign")?.trim() || "none");
  }

  if (external) {
    const host = incoming.hostname.toLowerCase();
    const match = platforms.find(([, , aliases]) => aliases.some((name) => host === name || host.endsWith(`.${name}`)));
    if (match) return result(match[0], match[1], "known_platform");
    return result(host.replace(/^www\./, ""), "referral", "parsed_referrer");
  }

  if (params.get("twclid")) return result("X (Twitter)", "social", "click_id");
  if (params.get("li_fat_id") || params.get("li_click_id")) return result("LinkedIn", "social", "click_id");
  if (params.get("fbclid")) return result("Facebook", "social", "click_id");

  const cachedSource = readSourceTag(cached?.source);
  if ((internal || isReload) && cachedSource && !/^(?:direct|source unknown|localhost)$/i.test(cachedSource)) {
    return result(cachedSource, cached.medium || "referral", "session_attribution", cached.campaign || "none");
  }

  if (/\blinkedin(?:app|\/)/i.test(userAgent)) return result("LinkedIn", "social", "user_agent");
  if (/\btwitter(?:android| for |\/)/i.test(userAgent)) return result("X (Twitter)", "social", "user_agent");
  if (/\binstagram\b/i.test(userAgent)) return result("Instagram", "social", "user_agent");
  if (/\b(?:fban|fbav)\//i.test(userAgent)) return result("Facebook", "social", "user_agent");
  return result(unknown, "none", "unattributed");
}

export function getTrafficSource() {
  const cacheKey = "last_attributed_source";
  let cached;
  try {
    cached = JSON.parse(sessionStorage.getItem(cacheKey));
  } catch {
    // Attribution also works with session storage disabled.
  }
  const result = resolveTrafficSource({
    url: new URL(window.location.href),
    referrer: document.referrer,
    userAgent: navigator.userAgent,
    cached,
    isReload: performance.getEntriesByType("navigation")[0]?.type === "reload",
  });
  try {
    if (result.method === "unattributed") sessionStorage.removeItem(cacheKey);
    else if (result.method !== "localhost") sessionStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // Keep the current visit usable without session storage.
  }
  return result;
}
