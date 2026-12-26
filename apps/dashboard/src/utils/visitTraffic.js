export const VISIT_TRAFFIC = {
  browser: { label: "Regular Visits" },
  bot: { label: "Detected Bot" },
  unknown: { label: "Unclassified" },
};

// Check automation markers first because crawler user agents can include browser tokens.
const automationAgent = /\b(?:bot|crawler|spider|googlebot(?:-[\w]+)?|bingbot|duckduckbot|yandexbot|baiduspider|applebot(?:-extended)?|petalbot|gptbot|claudebot|ccbot|bytespider|ahrefsbot|semrushbot|dotbot|mediapartners-google|facebookexternalhit|facebot|slackbot(?:-linkexpanding)?|slack-imgproxy|discordbot|twitterbot|linkedinbot|headlesschrome|phantomjs|webdriver|selenium|playwright|puppeteer)\b/i;
const browserAgent = /\b(?:chrome|chromium|crios|firefox|fxios|safari|edg|edga|edgios|opr|samsungbrowser)\/\d/i;

export function classifyVisit(userAgent) {
  if (typeof userAgent !== "string") return "unknown";
  if (automationAgent.test(userAgent)) return "bot";
  return browserAgent.test(userAgent) ? "browser" : "unknown";
}

export function countVisitTraffic(visits) {
  const counts = { browser: 0, bot: 0, unknown: 0 };
  for (const visit of visits) counts[visit.traffic]++;
  return counts;
}

export function getVisitTrafficBreakdown(visits, field) {
  const groups = new Map();
  for (const visit of visits) {
    if (visit.traffic !== "browser" && visit.traffic !== "bot") continue;
    const label = visit[field];
    const trimmed = typeof label === "string" ? label.trim() : "";
    const name = field === "os" && trimmed.toLowerCase() === "macos" ? "macOS" : trimmed || "Unknown";
    const counts = groups.get(name) ?? { name, regular: 0, bot: 0, total: 0 };
    if (visit.traffic === "browser") counts.regular++;
    else counts.bot++;
    counts.total++;
    groups.set(name, counts);
  }
  return [...groups.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}
