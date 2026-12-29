import { useState, useEffect, useMemo } from "react";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { tsToDate } from "../utils/timestamp";
import { getVisitRangeStart, useVisitTimeRange, VISIT_TIME_RANGES } from "../utils/visitTimeRanges";
import VisitTimeRangeFilter from "../components/VisitTimeRangeFilter";
import useVisitNetworks from "../hooks/useVisitNetworks";
import { classifyVisit, countVisitTraffic, getVisitTrafficBreakdown, VISIT_TRAFFIC } from "../utils/visitTraffic";
import { aggregateVisitSources } from "../utils/visitSources";
import { DONUT_PADDING_ANGLE, getDonutLabelPositions } from "../utils/donutLabels";
import { getVisitNetwork } from "../utils/visitNetworks";
import { countVisitNetworks, formatHostingCount, formatNetworkCount, HOSTING_NETWORK_NOTE } from "../utils/visitNetworkCounts";
import {
  Smartphone,
  Globe,
  Activity,
  Eye,
  Radar,
  Monitor,
  AlertTriangle,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  BarChart,
  Bar,
} from "recharts";

// Tactical Palette from Analytics
const COLORS = {
  emerald: "#059669",
  blue: "#3b82f6",
  amber: "#d97706",
  rose: "#e11d48",
  violet: "#7c3aed",
  hosting: "#a78bfa",
  zinc: "#52525b",
};
const PIE_COLORS = [
  COLORS.emerald,
  COLORS.blue,
  COLORS.amber,
  COLORS.rose,
  COLORS.violet,
  COLORS.zinc,
];
const NO_VISITS = [];

export default function Summary() {
  const [timeRange, setTimeRange] = useVisitTimeRange("analytics");
  const [, setAllTimeTotal] = useState(0);
  const [error, setError] = useState(null);
  const [, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    browser: 0,
    bot: 0,
    unknown: 0,
    desktop: 0,
    mobile: 0,
    chartData: [],
    visitsInRange: NO_VISITS,
    windows: 0,
    mac: 0,
    android: 0,
    ios: 0,
  });



  useEffect(() => {
    // UNLIMITED QUERY - Fetching ALL History
    const q = query(collection(db, "visits"), orderBy("timestamp", "desc"));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setError(null);
        const allData = snapshot.docs.map((doc) => {
          const data = doc.data();
          const createdAt = tsToDate(data.timestamp, new Date(0));
          return { ...data, createdAt, id: doc.id, traffic: classifyVisit(data) };
        });

        // 1. Set All-Time Total
        setAllTimeTotal(allData.length);

        // 2. Filter by Time Range (for stats cards)
        const startTime = getVisitRangeStart(timeRange) ?? new Date(0);
        const filteredData = allData.filter((d) => d.createdAt >= startTime);

        // Calc Stats (Based on FILTERED Data)
        const total = filteredData.length;
        const traffic = countVisitTraffic(filteredData);
        const browserVisits = filteredData.filter((d) => d.traffic === "browser");

        const mobileCount = browserVisits.filter((d) =>
          ["Android", "iOS"].includes(d.os)
        ).length;

        const desktopCount = browserVisits.filter((d) =>
          ["Windows", "MacOS", "Linux"].includes(d.os)
        ).length;

        // Granular OS Counts
        const windowsCount = browserVisits.filter(
          (d) => d.os === "Windows"
        ).length;
        const macCount = browserVisits.filter((d) => d.os === "MacOS").length;
        const androidCount = browserVisits.filter(
          (d) => d.os === "Android"
        ).length;
        const iosCount = browserVisits.filter((d) => d.os === "iOS").length;

        // Group by calendar day (ISO key for reliable sorting, display label for chart)
        const dailyMap = {};
        filteredData.forEach((d) => {
          if (!(d.createdAt instanceof Date) || isNaN(d.createdAt)) return;
          const isoKey = d.createdAt.toISOString().split("T")[0];
          const label = d.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          if (!dailyMap[isoKey]) dailyMap[isoKey] = { label, count: 0 };
          dailyMap[isoKey].count++;
        });
        // Sort chronologically, take most recent 30 days that had visits
        const chartData = Object.entries(dailyMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-30)
          .map(([, { label, count }]) => ({ name: label, value: count }));

        setStats({
          total,
          visitsInRange: filteredData,
          networkRange: timeRange,
          ...traffic,
          desktop: desktopCount,
          mobile: mobileCount,
          chartData,
          windows: windowsCount,
          mac: macCount,
          android: androidCount,
          ios: iosCount,
        });
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching analytics:", err);
        setError("Failed to connect to real-time stream.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, [timeRange]);

  const rangeReady = stats.networkRange === timeRange;
  const networks = useVisitNetworks(rangeReady ? stats.visitsInRange : NO_VISITS);
  const source = useMemo(
    () => aggregateVisitSources(stats.visitsInRange.filter((visit) => visit.traffic === "browser")),
    [stats.visitsInRange],
  );
  const { geo, os, topCountry, networkCounts } = useMemo(() => {
    const visits = stats.visitsInRange;
    const networkForVisit = (visit) => rangeReady ? getVisitNetwork(visit, networks) : undefined;
    const countries = getVisitTrafficBreakdown(visits, "country", networkForVisit);
    return {
      geo: countries.slice(0, 8),
      os: getVisitTrafficBreakdown(visits, "os", networkForVisit).map((entry, index) => ({
        ...entry,
        fill: PIE_COLORS[index % PIE_COLORS.length],
      })),
      topCountry: [...countries].sort((a, b) => b.regular - a.regular)
        .find(({ regular }) => regular > 0)?.name ?? "N/A",
      networkCounts: countVisitNetworks(visits, networkForVisit),
    };
  }, [stats.visitsInRange, networks, rangeReady]);

  const timeRangeLabel = VISIT_TIME_RANGES.find((opt) => opt.value === timeRange)?.label || timeRange;
  const largestSource = Math.max(1, ...source.map(({ value }) => value));
  const trafficBreakdown = [
    { label: VISIT_TRAFFIC.browser.label, value: stats.browser, color: "bg-emerald-500" },
    { label: "Detected Bots", value: stats.bot, color: "bg-amber-500" },
    { label: "Unclassified", value: stats.unknown, color: "bg-zinc-500" },
  ];
  const networkBreakdown = [
    { label: "Hosting Network", count: networkCounts.hosting, color: "bg-violet-400" },
    { label: "VPN / Proxy", count: networkCounts.vpnProxy, color: "bg-sky-400" },
  ];
  const browserBreakdown = [
    { label: "Desktop & Laptop", value: stats.desktop.toLocaleString(), Icon: Monitor },
    { label: "Mobile", value: stats.mobile.toLocaleString(), Icon: Smartphone },
    { label: "Top Country", value: stats.networkRange ? topCountry : "scanning...", Icon: Globe },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-zinc-800 pb-4 gap-4">
        <div>
          <div className="flex justify-between items-center w-full md:w-auto md:justify-start gap-3">
            <h1 className="tactical-header text-lg md:text-xl tracking-normal md:tracking-widest whitespace-nowrap">ANALYTICS DASHBOARD</h1>
            <div
              className={`flex items-center gap-2 px-2 py-0.5 rounded-full border transition-colors ${error
                ? "bg-red-950/30 border-red-900/50 text-red-500"
                : "bg-emerald-950/30 border-emerald-900/50 text-emerald-500 animate-pulse"
                }`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${error ? "bg-red-500" : "bg-emerald-500"
                  }`}
              ></div>
              <span className="text-[10px] uppercase font-bold tracking-widest">
                {error ? "Offline" : "Live"}
              </span>
            </div>
          </div>
          <p className="text-zinc-600 text-[10px] font-mono uppercase mt-1">
            Real-time Metrics & Analytics
          </p>
        </div>

        {/* Filter Controls (Top) */}
        <VisitTimeRangeFilter label="Analytics time range" value={timeRange} onChange={setTimeRange} />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-900/10 border border-red-900/30 p-3 flex items-center gap-3 text-red-400">
          <AlertTriangle size={18} />
          <span className="text-xs font-mono">{error}</span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="tactical-card min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="total-views-title">
          <div>
            <h2 id="total-views-title" className="flex items-center gap-2 text-[11px] font-bold font-mono uppercase tracking-widest text-zinc-400">
              <Eye size={16} className="text-blue-400" aria-hidden="true" /> Total Views
            </h2>
            <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-zinc-100">{stats.total.toLocaleString()}</p>
          </div>

          <div className="flex h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
            {trafficBreakdown.map(({ label, value, color }) => (
              <span key={label} className={color} style={{ width: `${stats.total ? (value / stats.total) * 100 : 0}%` }} />
            ))}
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">
            {trafficBreakdown.map(({ label, value, color }) => (
              <div key={label} className="min-w-0">
                <dt className="flex items-start gap-1.5 text-[10px] font-mono leading-tight text-zinc-400 sm:text-xs">
                  <span className={`mt-1 size-1.5 shrink-0 rounded-full ${color}`} aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-100">{value.toLocaleString()}</dd>
              </div>
            ))}
            {networkBreakdown.map(({ label, count, color }) => (
              <div key={label} className="min-w-0">
                <dt className="flex items-start gap-1.5 text-[10px] font-mono leading-tight text-zinc-400 sm:text-xs">
                  <span className={`mt-1 size-1.5 shrink-0 rounded-full ${color}`} aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-100">
                  {rangeReady ? formatNetworkCount(count, networkCounts.networkChecked, stats.total) : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            {HOSTING_NETWORK_NOTE} VPN / Proxy means the visit came through a VPN or proxy. Either label can apply to a person or a bot.
          </p>
        </section>

        <section className="tactical-card flex min-w-0 flex-col p-4 sm:p-5" aria-labelledby="browser-breakdown-title">
          <h2 id="browser-breakdown-title" className="mb-2 text-[11px] font-bold font-mono uppercase tracking-widest text-zinc-400">
            Regular Visit Breakdown
          </h2>
          <dl className="grid flex-1 auto-rows-fr divide-y divide-zinc-800">
            {browserBreakdown.map(({ label, value, Icon }) => (
              <div key={label} className="flex min-w-0 items-center justify-between gap-3 py-3">
                <dt className="flex items-center gap-2 font-mono text-xs text-zinc-400 sm:text-sm">
                  <Icon size={16} className="shrink-0 text-zinc-500" aria-hidden="true" /> {label}
                </dt>
                <dd className="min-w-0 break-words text-right text-base font-bold font-mono tabular-nums text-zinc-100">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Row 2: Desktop OS Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TacticalCard
          title="Windows"
          value={stats.windows}
          icon={<Monitor size={20} className="text-blue-400" />}
          sub="PC Systems"
          delay={400}
          filterLabel={timeRangeLabel}
        />
        <TacticalCard
          title="MacOS"
          value={stats.mac}
          icon={<Monitor size={20} className="text-zinc-400" />}
          sub="Apple Computers"
          delay={500}
          filterLabel={timeRangeLabel}
        />
      </div>

      {/* Row 3: Mobile OS Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TacticalCard
          title="Android"
          value={stats.android}
          icon={<Smartphone size={20} className="text-emerald-400" />}
          sub="Google OS"
          delay={600}
          filterLabel={timeRangeLabel}
        />
        <TacticalCard
          title="iOS"
          value={stats.ios}
          icon={<Smartphone size={20} className="text-zinc-100" />}
          sub="Apple Mobile"
          delay={700}
          filterLabel={timeRangeLabel}
        />
      </div>

      {/* Main Chart */}
      <div className="tactical-card p-6 border-l-4 border-l-emerald-600 relative overflow-hidden group hover:shadow-[0_0_30px_rgba(5,150,105,0.05)] transition-all duration-500">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
          <Activity size={100} />
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
          <div>
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2 font-mono">
              <Radar size={14} className="text-emerald-500" /> Visitor Trend
            </h3>
            <p className="text-[10px] text-zinc-600 font-mono mt-1">
              All recorded traffic over time
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Active Range:</span>
            <span className="text-xs font-mono font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5">{timeRangeLabel}</span>
          </div>
        </div>

        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={stats.chartData}
              margin={{ top: 10, right: 30, left: 0, bottom: 20 }}
            >
              <defs>
                <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "#52525b", fontSize: 9, fontFamily: "monospace" }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                angle={-35}
                textAnchor="end"
              />
              <YAxis
                stroke="#52525b"
                fontSize={10}
                fontFamily="monospace"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: "0px",
                  fontFamily: "monospace",
                }}
                itemStyle={{ color: "#10b981" }}
                formatter={(val) => [`${val} Signals`, "Activity"]}
                labelStyle={{ color: "#52525b" }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#059669"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorTraffic)"
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Analytics Drill-Down Grid */}
      <div className="space-y-6">
        {/* Operating Systems */}
        <section className="tactical-card min-w-0 p-4 sm:p-6" aria-labelledby="traffic-os-title">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 id="traffic-os-title" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-zinc-300">
              <Monitor size={14} className="shrink-0 text-blue-500" aria-hidden="true" /> Operating Systems
            </h3>
            <span className="shrink-0 rounded border border-zinc-700/50 px-2 py-0.5 font-mono text-[10px] text-zinc-400">{timeRangeLabel}</span>
          </div>
          {os.length > 0 ? (
            <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="h-56 min-w-0 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart margin={{ top: 12, bottom: 12, left: 56, right: 56 }}>
                    <Pie
                      data={os}
                      dataKey="total"
                      nameKey="name"
                      startAngle={0}
                      endAngle={360}
                      innerRadius="58%"
                      outerRadius="84%"
                      paddingAngle={DONUT_PADDING_ANGLE}
                      label={<OperatingSystemLabel entries={os} />}
                      labelLine={false}
                      stroke="none"
                    />
                    <Tooltip content={<TrafficBreakdownTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <TrafficBreakdownTable entries={os} groupLabel="System" />
            </div>
          ) : <p className="py-8 text-center font-mono text-xs text-zinc-400">No classified visits in this time range.</p>}
        </section>

        {/* Top Locations */}
        <section className="tactical-card min-w-0 p-4 sm:p-6" aria-labelledby="traffic-locations-title">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 id="traffic-locations-title" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-zinc-300">
              <Globe size={14} className="shrink-0 text-emerald-500" aria-hidden="true" /> Top Locations
            </h3>
            <span className="shrink-0 rounded border border-zinc-700/50 px-2 py-0.5 font-mono text-[10px] text-zinc-400">{timeRangeLabel}</span>
          </div>
          {geo.length > 0 ? (
            <div className="space-y-4">
              <div className="h-56 min-w-0 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={geo} margin={{ top: 8, right: 8 }} barCategoryGap="27%" maxBarSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#a1a1aa", fontSize: 10, fontFamily: "monospace" }}
                      tickFormatter={(name) => name.length > 13 ? name.slice(0, 12) + "…" : name}
                      minTickGap={10}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      width={62}
                      tick={{ fill: "#a1a1aa", fontSize: 10, fontFamily: "monospace" }}
                      label={{ value: "Visits", angle: -90, position: "insideLeft", fill: "#a1a1aa", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{ fill: "#27272a", opacity: 0.4 }} content={<TrafficBreakdownTooltip />} />
                    <Bar dataKey="regular" name="Regular Visits" stackId="traffic" fill={COLORS.emerald} />
                    <Bar dataKey="bot" name="Detected Bots" stackId="traffic" fill={COLORS.amber} />
                    <Bar
                      dataKey="hosting"
                      name="Hosting Network"
                      fill={COLORS.hosting}
                      minPointSize={(value) => value > 0 ? 4 : 0}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <TrafficBreakdownTable entries={geo} groupLabel="Country" />
            </div>
          ) : <p className="py-8 text-center font-mono text-xs text-zinc-400">No classified visits in this time range.</p>}
        </section>

        <section className="tactical-card min-w-0 p-4 sm:p-6" aria-labelledby="visit-sources-title">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 id="visit-sources-title" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-zinc-300">
              <Activity size={14} className="shrink-0 text-amber-500" aria-hidden="true" /> Regular Visit Sources
            </h3>
            <span className="shrink-0 rounded border border-zinc-700/50 px-2 py-0.5 font-mono text-[10px] text-zinc-400">{timeRangeLabel}</span>
          </div>
          {source.length > 0 ? (
            <>
              <ul className="space-y-3 font-mono text-xs" aria-label="Visit count by source">
                {source.map(({ name, value, kind }) => (
                  <li key={kind ?? `source:${name}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto]">
                    <span className="break-words text-zinc-300">{name}</span>
                    <span className="col-span-2 row-start-2 h-1.5 min-w-0 overflow-hidden rounded-full bg-zinc-800 sm:col-span-1 sm:col-start-2 sm:row-start-1" aria-hidden="true">
                      <span className={`block h-full rounded-full ${kind ? "bg-zinc-500" : "bg-amber-500"}`} style={{ width: `${(value / largestSource) * 100}%` }} />
                    </span>
                    <span className="col-start-2 row-start-1 text-right font-bold tabular-nums text-zinc-100 sm:col-start-3">{value.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
              {source.some(({ kind }) => kind === "unknown") && (
                <p className="mt-4 text-xs text-zinc-400">Source Unknown includes direct visits and visits where the referring app or site was hidden.</p>
              )}
            </>
          ) : <p className="py-8 text-center font-mono text-xs text-zinc-400">No regular visits in this time range.</p>}
        </section>
      </div>
    </div>
  );
}

// Enhanced Card Component
function OperatingSystemLabel({ entries, name, fill, cx, cy, outerRadius, payload }) {
  const position = getDonutLabelPositions(entries, cx, cy, outerRadius).get(name);
  if (!position) return null;
  const { startX, startY, elbowX, x, y, textAnchor } = position;
  const label = name.length > 8 ? `${name.slice(0, 7)}…` : name;

  return (
    <g aria-hidden="true" pointerEvents="none">
      <polyline points={`${startX},${startY} ${elbowX},${y} ${x},${y}`} fill="none" stroke={fill} />
      {payload?.hosting > 0 && (
        <circle cx={elbowX} cy={y} r={3} fill={COLORS.hosting} stroke="#18181b" strokeWidth={1} />
      )}
      <text
        x={x + (textAnchor === "start" ? 3 : -3)}
        y={y}
        textAnchor={textAnchor}
        dominantBaseline="central"
        className="fill-zinc-200 font-mono text-[10px]"
      >
        {label}
      </text>
    </g>
  );
}

function TrafficBreakdownTooltip({ active, payload }) {
  const entry = payload?.[0]?.payload;
  if (!active || !entry) return null;

  return (
    <div className="max-w-48 break-words rounded border border-zinc-700 bg-zinc-950 p-2 font-mono text-xs text-zinc-200 shadow-lg">
      <p className="mb-1 font-bold">{entry.name}</p>
      <p className="text-emerald-400">{entry.regular.toLocaleString()} Regular Visits</p>
      <p className="text-amber-400">{entry.bot.toLocaleString()} Detected Bots</p>
      <p className="text-violet-300">{formatHostingCount(entry, entry.total)} Hosting Network</p>
    </div>
  );
}

function TrafficBreakdownTable({ entries, groupLabel }) {
  return (
    <table className="w-full table-fixed border-collapse text-left font-mono text-xs">
      <caption className="pb-2 text-left text-[11px] text-zinc-400">
        <span className="text-emerald-400">R = Regular Visits</span>
        <span className="ml-3 inline-block text-amber-400">B = Detected Bots</span>
        <span className="ml-3 inline-block text-violet-300">
          <span className="mr-1 inline-block size-1.5 rounded-full bg-violet-400" aria-hidden="true" />
          H = Hosting Network
        </span>
      </caption>
      <thead className="border-b border-zinc-700 text-zinc-400">
        <tr>
          <th scope="col" className="pb-2 font-medium">{groupLabel}</th>
          <th scope="col" aria-label="Regular Visits" className="w-10 pb-2 text-right font-medium text-emerald-400 sm:w-16">R</th>
          <th scope="col" aria-label="Detected Bots" className="w-10 pb-2 text-right font-medium text-amber-400 sm:w-16">B</th>
          <th scope="col" aria-label="Hosting Network" className="w-10 pb-2 text-right font-medium text-violet-300 sm:w-16">H</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-800 text-zinc-200">
        {entries.map((entry) => (
          <tr key={entry.name}>
            <th scope="row" className="break-words py-2 pr-2 font-medium">
              {entry.fill && <span className="mr-2 inline-block size-2 rounded-sm" style={{ backgroundColor: entry.fill }} aria-hidden="true" />}
              {entry.name}
            </th>
            <td className="py-2 text-right tabular-nums">{entry.regular.toLocaleString()}</td>
            <td className="py-2 text-right tabular-nums">{entry.bot.toLocaleString()}</td>
            <td className="py-2 text-right tabular-nums text-violet-300">{formatHostingCount(entry, entry.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TacticalCard({ title, value, icon, sub, delay = 0, filterLabel }) {
  return (
    <div
      className="tactical-card p-5 group hover:bg-zinc-900/80 transition-all duration-300 relative overflow-hidden border border-zinc-800 hover:border-zinc-600 hover:shadow-[0_0_20px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards"
      style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
    >
      {/* Background Glow */}
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors"></div>

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className="p-2 bg-zinc-900 border border-zinc-800 group-hover:border-emerald-500/30 group-hover:text-emerald-400 transition-colors text-zinc-400">
          {icon}
        </div>
        {/* Dynamic Corner */}
        {filterLabel ? (
          <span className="text-[9px] font-mono text-zinc-600 bg-zinc-800/50 px-2 py-0.5 rounded border border-zinc-700/50">
            {filterLabel}
          </span>
        ) : (
          <div className="w-1.5 h-1.5 bg-zinc-800 group-hover:bg-emerald-500 transition-colors"></div>
        )}
      </div>

      <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1 font-mono group-hover:text-zinc-400 transition-colors">
        {title}
      </p>
      <p className="text-2xl font-bold text-zinc-100 font-mono truncate tracking-tight group-hover:text-white group-hover:scale-105 origin-left transition-transform">
        {value}
      </p>
      {sub && (
        <p className="text-[10px] text-zinc-600 mt-2 font-mono uppercase tracking-wider group-hover:text-emerald-800 transition-colors">
          {sub}
        </p>
      )}
    </div>
  );
}
