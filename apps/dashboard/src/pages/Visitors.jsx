import { useState } from "react";
import { formatTimestamp } from "../utils/timestamp";
import { useVisitTimeRange } from "../utils/visitTimeRanges";
import VisitTimeRangeFilter from "../components/VisitTimeRangeFilter";
import { countVisitTraffic, VISIT_TRAFFIC } from "../utils/visitTraffic";
import { getVisitLocation, getVisitSource } from "../utils/visitSources";
import useDashboardVisits from "../hooks/useDashboardVisits";
import { HOSTING_NETWORK_NOTE } from "../utils/visitNetworks";

const trafficFilters = [
  ["all", "All Visits"],
  ...Object.entries(VISIT_TRAFFIC).map(([value, { label }]) => [value, label]),
];

const trafficBadge = {
  browser: "border-emerald-500/30 text-emerald-400",
  bot: "border-amber-500/30 text-amber-400",
  unknown: "border-zinc-700 text-zinc-400",
  hosting: "border-violet-500/30 text-violet-300",
  vpnProxy: "border-sky-500/30 text-sky-300",
  localhost: "border-pink-500/30 text-pink-300",
};

function VisitTrafficBadge({ visit }) {
  const { traffic, trafficReason } = visit;
  return (
    <span title={traffic === "hosting" ? HOSTING_NETWORK_NOTE : trafficReason ?? undefined}
      className={`inline-block border px-1.5 py-0.5 text-[9px] font-mono uppercase ${trafficBadge[traffic]}`}>
      {VISIT_TRAFFIC[traffic].label}
    </span>
  );
}

export default function Visitors() {
  const [timeRange, setTimeRange] = useVisitTimeRange("recent-visitors");
  const [trafficFilter, setTrafficFilter] = useState("all");
  const { visitsInRange, hasSnapshot, error } = useDashboardVisits(timeRange);
  const streamState = error ? "offline" : hasSnapshot ? "live" : "loading";
  const counts = { all: visitsInRange.length, ...countVisitTraffic(visitsInRange) };
  const visibleVisits = trafficFilter === "all"
    ? visitsInRange
    : visitsInRange.filter((visit) => visit.traffic === trafficFilter);

  return (
    <div className="space-y-2.5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-3 pb-1">
        <div>
          <h1 className="tactical-header text-sm md:text-base tracking-normal md:tracking-widest">
            Recent Visitors
          </h1>
          <p className="text-zinc-600 text-[9px] font-mono uppercase">Real-time List</p>
        </div>
        <div className="flex min-w-0 flex-col items-start lg:items-end gap-1.5">
          <VisitTimeRangeFilter label="Recent visitors time range" value={timeRange} onChange={setTimeRange} />
          <div role="status" className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase tracking-widest w-fit ${
            streamState === "live" ? "border-emerald-900/30 text-emerald-500" : "border-zinc-700 text-zinc-400"
          }`}>
            {{ loading: "Connecting", live: "Monitoring Active", offline: "Monitoring Offline" }[streamState]}
          </div>
        </div>
      </div>

      <div role="group" aria-label="Recent visitors counts and traffic filters" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
        {trafficFilters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={trafficFilter === value}
            onClick={() => setTrafficFilter(value)}
            className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border px-3 py-2 text-left text-[11px] font-mono transition-colors ${
              trafficFilter === value
                ? "border-emerald-500/60 bg-emerald-950/40 text-emerald-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
            }`}
          >
            <span>{label}</span>
            <span className="font-bold tabular-nums">{hasSnapshot ? counts[value].toLocaleString() : "—"}</span>
          </button>
        ))}
      </div>

      {/* Visitor Cards */}
      <div className="space-y-2">
        {visibleVisits.map((v) => (
          <div
            key={v.id}
            className={`tactical-card px-3 py-2.5 border-l-2 ${v.traffic === "bot" ? "border-l-amber-600" : v.traffic === "localhost" ? "border-l-pink-500" : "border-l-zinc-700"}`}
          >
            {/* Row 1: Date-Time | Location | IP Address */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
              {/* Date-Time */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Date & Time</p>
                <p className="text-zinc-400 text-[11px] font-mono">{formatTimestamp(v.timestamp)}</p>
                {v.traffic !== "hosting" && v.traffic !== "vpnProxy" && (
                  <div className="mt-1"><VisitTrafficBadge visit={v} /></div>
                )}
              </div>

              {/* Location */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Location</p>
                <p className="text-zinc-300 text-[11px]">{getVisitLocation(v)}</p>
              </div>

              {/* IP Address */}
              <div className="min-w-0">
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">IP Address</p>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <div className="flex min-w-0 items-center gap-1">
                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse shrink-0"></div>
                    <span className="min-w-0 break-all text-emerald-400 text-[11px] font-mono font-semibold">{v.ip}</span>
                  </div>
                  {(v.traffic === "hosting" || v.traffic === "vpnProxy") && <VisitTrafficBadge visit={v} />}
                </div>
              </div>
            </div>

            {/* Row 2: Platform | Source | Visitor ID */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-800/40">
              {/* Platform */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Platform</p>
                <p className="text-zinc-300 text-[11px] font-mono">{v.os}</p>
              </div>

              {/* Source */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Source</p>
                <p className="text-zinc-400 text-[11px] break-words">{getVisitSource(v)}</p>
              </div>

              {/* Visitor ID */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Visitor ID</p>
                <p className="text-zinc-500 text-[10px] font-mono break-all">{v.visitorId}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {streamState === "offline" && (
        <p role="alert" className="tactical-card p-5 text-center text-[11px] font-mono text-amber-400">
          The live visitor feed is unavailable.
        </p>
      )}
      {streamState === "live" && visibleVisits.length === 0 && (
        <div className="tactical-card p-5 text-center">
          <p className="text-zinc-400 text-[11px] font-mono">No visits match the selected filters.</p>
        </div>
      )}

      {/* Summary */}
      {visibleVisits.length > 0 && (
        <div className="text-center pt-1">
          <p className="text-zinc-600 text-[9px] font-mono uppercase">
            Showing {visibleVisits.length} of {visitsInRange.length} visits
          </p>
        </div>
      )}
    </div>
  );
}
