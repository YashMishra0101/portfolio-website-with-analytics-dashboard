import { HOSTING_NETWORK_NOTE } from "../utils/visitNetworks";
import { VISIT_TRAFFIC } from "../utils/visitTraffic";

const trafficBadge = {
  browser: "border-emerald-500/30 text-emerald-400",
  bot: "border-amber-500/30 text-amber-400",
  unknown: "border-zinc-700 text-zinc-400",
  hosting: "border-violet-500/30 text-violet-300",
  vpnProxy: "border-sky-500/30 text-sky-300",
  localhost: "border-pink-500/30 text-pink-300",
};

export default function VisitTrafficBadge({ visit }) {
  const { traffic, trafficReason } = visit;
  return (
    <span title={traffic === "hosting" ? HOSTING_NETWORK_NOTE : trafficReason ?? undefined}
      className={`inline-block border px-1.5 py-0.5 text-[9px] font-mono uppercase ${trafficBadge[traffic]}`}>
      {VISIT_TRAFFIC[traffic].label}
    </span>
  );
}
