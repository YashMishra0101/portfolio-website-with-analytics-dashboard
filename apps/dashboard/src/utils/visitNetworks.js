import { auth } from "../firebase";
import { isKnownHostingProvider } from "./visitTraffic.js";

export const NETWORK_BATCH_SIZE = 8;
const leaseweb = /\bleaseweb\b/i;
export const NETWORK_BADGES = {
  vpnProxy: { label: "VPN / Proxy", color: "border-sky-500/30 text-sky-300" },
  hosting: { label: "Hosting Network", color: "border-violet-500/30 text-violet-300" },
  unknown: { label: "Network Unknown", color: "border-zinc-700 text-zinc-400" },
};

export function getLookupIp(ip) {
  return typeof ip === "string" && ip.length <= 45 && /[.:]/.test(ip) && /^[0-9a-f:.]+$/i.test(ip)
    ? ip
    : undefined;
}

export function getVisitNetwork(visit, networks) {
  const detected = networks.get(getLookupIp(visit.ip));
  if (detected && detected !== "unknown") return detected;

  // Visit records already include the reported provider. A known host can
  // still be labeled when the IP lookup is pending or the quota is exhausted.
  const provider = visit.isp;
  if (isKnownHostingProvider(provider) || (typeof provider === "string" && leaseweb.test(provider))) {
    return "hosting";
  }
  return detected;
}

export async function fetchVisitNetworks(ips, signal) {
  const user = auth?.currentUser;
  if (!user) throw new Error("Dashboard sign-in required");
  const token = await user.getIdToken();
  signal.throwIfAborted();
  if (auth.currentUser !== user) throw new Error("Dashboard session changed");

  const response = await fetch("/api/visit-networks", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ips }),
    cache: "no-store",
    mode: "same-origin",
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("Network lookup unavailable");
  const { networks, deferred } = await response.json();
  if (auth.currentUser !== user || !Array.isArray(networks) || networks.length !== ips.length) {
    throw new Error("Network lookup unavailable");
  }

  return {
    types: networks.map((type) => (
      type === "vpnProxy" || type === "hosting" || type === "unflagged" ? type : "unknown"
    )),
    deferred: deferred === true,
  };
}
