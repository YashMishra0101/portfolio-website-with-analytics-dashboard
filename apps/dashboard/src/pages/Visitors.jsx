import { useState, useEffect, useMemo } from "react";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { tsToDate, formatTimestamp } from "../utils/timestamp";
import { getVisitRangeStart, useVisitTimeRange } from "../utils/visitTimeRanges";
import VisitTimeRangeFilter from "../components/VisitTimeRangeFilter";
import { classifyVisit, countVisitTraffic, getVisitTrafficReason, VISIT_TRAFFIC } from "../utils/visitTraffic";
import { getVisitSource } from "../utils/visitSources";
import useVisitNetworks from "../hooks/useVisitNetworks";
import { getVisitNetwork, NETWORK_BADGES } from "../utils/visitNetworks";
import { countVisitNetworks, formatHostingCount, HOSTING_NETWORK_NOTE } from "../utils/visitNetworkCounts";

const trafficFilters = [
  ["all", "All Visits"],
  ...Object.entries(VISIT_TRAFFIC).map(([value, { label }]) => [value, label]),
];

const trafficBadge = {
  browser: "border-emerald-500/30 text-emerald-400",
  bot: "border-amber-500/30 text-amber-400",
  unknown: "border-zinc-700 text-zinc-400",
};

function VisitNetworkBadge({ type }) {
  const badge = NETWORK_BADGES[type];
  if (!badge) return null;
  return (
    <span title={type === "hosting" ? HOSTING_NETWORK_NOTE : undefined}
      className={`border px-1.5 py-0.5 text-[9px] font-mono uppercase ${badge.color}`}>
      {badge.label}
    </span>
  );
}

export default function Visitors() {
  const [visits, setVisits] = useState([]);
  const [timeRange, setTimeRange] = useVisitTimeRange("recent-visitors");
  const [trafficFilter, setTrafficFilter] = useState("all");
  const [streamState, setStreamState] = useState("loading");

  useEffect(() => {
    const q = query(collection(db, "visits"), orderBy("timestamp", "desc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => {
          const visit = doc.data();
          return {
            ...visit,
            id: doc.id,
            traffic: classifyVisit(visit),
            trafficReason: getVisitTrafficReason(visit),
          };
        });
        data.sort((a, b) => {
          const timeA = tsToDate(a.timestamp, new Date(0)).getTime();
          const timeB = tsToDate(b.timestamp, new Date(0)).getTime();
          return timeB - timeA;
        });
        setVisits(data);
        setStreamState("live");
      },
      (error) => {
        console.error("Error fetching visitors:", error);
        setStreamState("offline");
      }
    );
    return () => unsub();
  }, []);
  const visitsInRange = useMemo(() => {
    const startTime = getVisitRangeStart(timeRange);
    if (!startTime) return visits;
    return visits.filter((visit) => {
      const date = tsToDate(visit.timestamp, null);
      return date && date >= startTime;
    });
  }, [visits, timeRange]);
  const networks = useVisitNetworks(visitsInRange);
  const networkCounts = countVisitNetworks(visitsInRange, (visit) => getVisitNetwork(visit, networks));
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

      <div role="group" aria-label="Recent visitors counts and traffic filters" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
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
            <span className="font-bold tabular-nums">{streamState === "loading" ? "—" : counts[value]}</span>
          </button>
        ))}
        <div title={HOSTING_NETWORK_NOTE}
          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border border-zinc-800 bg-zinc-900 px-3 py-2 text-[11px] font-mono text-zinc-300">
          <span>Hosting Network</span>
          <span className="font-bold tabular-nums">
            {streamState === "loading" ? "—" : formatHostingCount(networkCounts, visitsInRange.length)}
          </span>
        </div>
      </div>

      {/* Visitor Cards */}
      <div className="space-y-2">
        {visibleVisits.map((v) => (
          <div
            key={v.id}
            className={`tactical-card px-3 py-2.5 border-l-2 ${v.traffic === "bot" ? "border-l-amber-600" : "border-l-zinc-700"}`}
          >
            {/* Row 1: Date-Time | Location | IP Address */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
              {/* Date-Time */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Date & Time</p>
                <p className="text-zinc-400 text-[11px] font-mono">{formatTimestamp(v.timestamp)}</p>
                <span
                  title={v.trafficReason ?? undefined}
                  className={`mt-1 inline-block border px-1.5 py-0.5 text-[9px] font-mono uppercase ${trafficBadge[v.traffic]}`}
                >
                  {VISIT_TRAFFIC[v.traffic].label}
                </span>
              </div>

              {/* Location */}
              <div>
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Location</p>
                <p className="text-zinc-300 text-[11px]">{v.city}, {v.country}</p>
              </div>

              {/* IP Address */}
              <div className="min-w-0">
                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">IP Address</p>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <div className="flex min-w-0 items-center gap-1">
                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse shrink-0"></div>
                    <span className="min-w-0 break-all text-emerald-400 text-[11px] font-mono font-semibold">{v.ip}</span>
                  </div>
                  <VisitNetworkBadge type={getVisitNetwork(v, networks)} />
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
