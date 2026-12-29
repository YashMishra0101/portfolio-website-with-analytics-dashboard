export const HOSTING_NETWORK_NOTE = "Hosting Network means the visit came from an IP address used by a hosting company.";

export function countVisitNetwork(counts, type) {
  if (type === "hosting") counts.hosting++;
  if (type === "hosting" || type === "vpnProxy" || type === "unflagged") counts.networkChecked++;
}

export function countVisitNetworks(visits, networkForVisit) {
  const counts = { hosting: 0, vpnProxy: 0, networkChecked: 0 };
  for (const visit of visits) {
    const type = networkForVisit(visit);
    if (type === "vpnProxy") counts.vpnProxy++;
    countVisitNetwork(counts, type);
  }
  return counts;
}

export function formatHostingCount({ hosting, networkChecked }, total) {
  return formatNetworkCount(hosting, networkChecked, total);
}

export function formatNetworkCount(count, networkChecked, total) {
  if (total === 0) return "0";
  if (count === 0 && networkChecked < total) return "—";
  return count.toLocaleString();
}
