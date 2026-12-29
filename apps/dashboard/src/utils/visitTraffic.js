import { countVisitNetwork } from "./visitNetworkCounts.js";

export const VISIT_TRAFFIC = {
  browser: { label: "Regular Visits" },
  bot: { label: "Detected Bot" },
  unknown: { label: "Unclassified" },
};

// Check automation markers first because crawler/scanner user agents often include browser tokens.
const botSignalMarker = /\[BotSignals:[^\]]+\]/i;
// Real Android brand whose name ends in "bot" — strip before generic suffix matching.
const cubotBrandToken = /\bcubot\b/gi;
const genericAutomationSuffix = /(?:bots?|crawlers?|spiders?|scrapers?)(?=$|[^a-z])/i;
const automationAgent =
  /\b(?:googlebot(?:-[\w]+)?|google-inspectiontool|google-safety|google-read-aloud|adsbot-google|mediapartners-google|storebot-google|bingbot|bingpreview|duckduckbot|yandexbot|baiduspider|applebot(?:-extended)?|petalbot|slurp|ahrefsbot|semrushbot|dotbot|mj12bot|rogerbot|exabot|sogou|seznambot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|ccbot|bytespider|amazonbot|cohere-ai|meta-externalagent|meta-externalfetcher|facebookexternalhit|facebot|slackbot(?:-linkexpanding)?|slack-imgproxy|discordbot|twitterbot|linkedinbot|telegrambot|embedly|quora link preview|skypeuripreview|feedfetcher|feedly|archive\.org_bot|ia_archiver|wayback|w3c_validator|headlesschrome|chrome-headless|phantomjs|slimerjs|casperjs|nightmare|webdriver|chromedriver|geckodriver|selenium|playwright|puppeteer|cypress|lighthouse|chrome-lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|betterstack|site24x7|webpagetest|speedcurve|debugbear|urlscan|virustotal|ssllabs|observatory|securityheaders|security-headers|immuniweb|sucuri|sitecheck|sitechecker|detectify|intruder|probely|pentest-tools|pentesttools|nessus|acunetix|nikto|sqlmap|nuclei|wpscan|burpsuite|owasp zap|zgrab|masscan|censys|shodan|netcraft|check-host|checkhost|screaming frog|sitebulb|deepcrawl|lumar|prerender|rendertron|httrack|scrapy|python-requests|python-urllib|aiohttp|httpx|go-http-client|apache-httpclient|libwww-perl|undici|node-fetch|curl\/\d+|wget\/\d+|httpie\/\d+|axios\/\d+|got\/\d+|okhttp\/\d+|java\/\d+|php\/\d+|ruby\/\d+)\b/i;
const whatsappClient = /\bwhatsapp\/\d/i;
const browserAgent = /\b(?:chrome|chromium|crios|firefox|fxios|safari|edg|edga|edgios|opr|samsungbrowser)\/\d/i;
const appleWebKitAgent = /\bapplewebkit\/\d/i;

// Unambiguous security scanner and internet-measurement organizations.
const scannerIsp =
  /\b(?:censys|shodan|securitytrails|qualys|rapid7|tenable|detectify|sucuri|urlscan|netcraft|virustotal|recorded\s+future|binaryedge|onyphe|driftnet|internet\s+measurement|alphastrike|shadowserver|zgrab|project\s+sonar|stretchoid|modat)\b/i;

// Pure cloud compute, VPS, and hosting providers (excludes consumer VPN/relay hosts like Cloudflare/Fastly/M247/Datacamp/Google Fiber).
const hostingIsp =
  /\b(?:amazon\s+technologies|amazon\s+data\s+services|amazon\.com|amazon\s+web\s+services|aws|google\s+cloud|as396982|microsoft\s+azure|azure|digitalocean|hetzner|ovh|linode|akamai\s+connected\s+cloud|vultr|choopa|the\s+constant\s+company|oracle\s+cloud|oracle\s+corporation|alibaba|aliyun|tencent|huawei\s+cloud|byteplus|bytedance|contabo|scaleway|upcloud|kamatera|colocrossing|quadranet|psychz|softlayer|ibm\s+cloud|rackspace|servercentral|fly\.io|render\s*,?\s*inc|railway|heroku|netlify|vercel|ionos|hostinger|bluehost|godaddy)\b/i;

const googleFiberIsp = /\bgoogle\s+fiber\b/i;
const googleLlcIsp = /\bgoogle\s*,?\s*llc\b/i;
const microsoftCorpIsp = /\bmicrosoft\s+corp(?:oration)?\b/i;
const headlessScreenRes = new Set(["800x600", "1024x768"]);
const invalidScreenRes = new Set(["0x0", "1x1"]);

export function isKnownHostingProvider(isp) {
  return typeof isp === "string" && hostingIsp.test(isp);
}

function isAutomatedUserAgent(userAgent) {
  if (automationAgent.test(userAgent)) return true;
  if (genericAutomationSuffix.test(userAgent.replace(cubotBrandToken, ""))) return true;
  if (
    whatsappClient.test(userAgent) &&
    !browserAgent.test(userAgent) &&
    !appleWebKitAgent.test(userAgent)
  ) {
    return true;
  }
  return false;
}

function normalizeVisit(visitOrUserAgent) {
  if (typeof visitOrUserAgent === "string") {
    return { userAgent: visitOrUserAgent, isp: "", os: "", screenRes: "" };
  }
  if (!visitOrUserAgent || typeof visitOrUserAgent !== "object") {
    return null;
  }
  return {
    userAgent: typeof visitOrUserAgent.userAgent === "string" ? visitOrUserAgent.userAgent : "",
    isp: typeof visitOrUserAgent.isp === "string" ? visitOrUserAgent.isp.trim() : "",
    os: typeof visitOrUserAgent.os === "string" ? visitOrUserAgent.os.trim().toLowerCase() : "",
    screenRes:
      typeof visitOrUserAgent.screenRes === "string" ? visitOrUserAgent.screenRes.trim() : "",
  };
}

export function getVisitTrafficReason(visitOrUserAgent) {
  const visit = normalizeVisit(visitOrUserAgent);
  if (!visit) return null;

  const { userAgent, isp, os, screenRes } = visit;
  if (botSignalMarker.test(userAgent)) {
    return "Headless or automation browser signal";
  }
  if (isAutomatedUserAgent(userAgent)) {
    return "Known bot or scanner user agent";
  }
  if (invalidScreenRes.has(screenRes)) {
    return "Invalid screen dimensions";
  }
  if (isp && scannerIsp.test(isp)) {
    return "Security scanner network";
  }
  if (isKnownHostingProvider(isp)) {
    return "Cloud or hosting network";
  }
  if (isp && ((googleLlcIsp.test(isp) && !googleFiberIsp.test(isp)) || microsoftCorpIsp.test(isp))) {
    const isHeadlessOs = os === "" || os === "linux" || os === "unknown";
    if (isHeadlessOs || headlessScreenRes.has(screenRes)) {
      return "Cloud network with automated profile";
    }
  }
  return null;
}

export function classifyVisit(visitOrUserAgent) {
  const visit = normalizeVisit(visitOrUserAgent);
  if (!visit) return "unknown";
  if (getVisitTrafficReason(visit)) return "bot";
  return browserAgent.test(visit.userAgent) ? "browser" : "unknown";
}

export function countVisitTraffic(visits) {
  const counts = { browser: 0, bot: 0, unknown: 0 };
  for (const visit of visits) counts[visit.traffic]++;
  return counts;
}

export function getVisitTrafficBreakdown(visits, field, networkForVisit) {
  const groups = new Map();
  for (const visit of visits) {
    if (visit.traffic !== "browser" && visit.traffic !== "bot") continue;
    const label = visit[field];
    const trimmed = typeof label === "string" ? label.trim() : "";
    const name = field === "os" && trimmed.toLowerCase() === "macos" ? "macOS" : trimmed || "Unknown";
    const counts = groups.get(name) ?? { name, regular: 0, bot: 0, total: 0, hosting: 0, networkChecked: 0 };
    if (visit.traffic === "browser") counts.regular++;
    else counts.bot++;
    counts.total++;
    countVisitNetwork(counts, networkForVisit?.(visit));
    groups.set(name, counts);
  }
  return [...groups.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}
