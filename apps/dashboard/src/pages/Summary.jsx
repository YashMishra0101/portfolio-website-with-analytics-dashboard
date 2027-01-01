import { useMemo } from "react";
import { useVisitTimeRange, VISIT_TIME_RANGES } from "../utils/visitTimeRanges";
import VisitTimeRangeFilter from "../components/VisitTimeRangeFilter";
import useDashboardVisits from "../hooks/useDashboardVisits";
import { countVisitTraffic, getVisitTrafficBreakdown, VISIT_TRAFFIC } from "../utils/visitTraffic";
import { aggregateVisitSources, LOCALHOST_LABEL } from "../utils/visitSources";
import { DONUT_PADDING_ANGLE, getDonutLabelPositions } from "../utils/donutLabels";
import { localDateKey } from "../utils/timestamp";
import {
  Smartphone,
  Globe,
  Activity,
  Eye,
  Radar,
  Monitor,
  AlertTriangle,
  Apple,
  CircleHelp,
  Grid2X2,
  TabletSmartphone,
  Terminal,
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
  vpnProxy: "#38bdf8",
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
const TRAFFIC_COLORS = {
  browser: "#10b981",
  bot: "#f59e0b",
  unknown: "#a1a1aa",
  hosting: COLORS.hosting,
  vpnProxy: COLORS.vpnProxy,
  localhost: "#f472b6",
};
const TRAFFIC_SERIES = Object.entries(VISIT_TRAFFIC).map(([key, traffic]) => ({
  key,
  ...traffic,
  color: TRAFFIC_COLORS[key],
}));
const LOCATION_TRAFFIC_SERIES = TRAFFIC_SERIES.filter(({ key }) => key !== "localhost");
const OS_PLATFORMS = [
  { name: "Windows", description: "PC Systems", Icon: Grid2X2, color: "text-blue-400" },
  { name: "macOS", description: "Apple Computers", Icon: Apple, color: "text-zinc-300" },
  { name: "Android", description: "Google OS", Icon: TabletSmartphone, color: "text-emerald-400" },
  { name: "iOS", description: "Apple Mobile", Icon: Smartphone, color: "text-zinc-100" },
  { name: "Linux", description: "Linux Systems", Icon: Terminal, color: "text-amber-400" },
  { name: "Unknown", description: "OS Unavailable", Icon: CircleHelp, color: "text-zinc-400" },
];

export default function Summary() {
  const [timeRange, setTimeRange] = useVisitTimeRange("analytics");
  const { visitsInRange, hasSnapshot, error } = useDashboardVisits(timeRange);
  const stats = useMemo(() => {
    const browserVisits = visitsInRange.filter((visit) => visit.traffic === "browser");
    let desktop = 0;
    let mobile = 0;
    for (const { os } of browserVisits) {
      const platform = typeof os === "string" ? os.trim().toLowerCase() : "";
      if (["windows", "macos", "linux"].includes(platform)) desktop++;
      if (["android", "ios"].includes(platform)) mobile++;
    }
    const dailyMap = new Map();
    for (const { createdAt } of visitsInRange) {
      if (!createdAt) continue;
      const key = localDateKey(createdAt);
      const entry = dailyMap.get(key) ?? {
        name: createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        value: 0,
      };
      entry.value++;
      dailyMap.set(key, entry);
    }

    return {
      total: visitsInRange.length,
      ...countVisitTraffic(visitsInRange),
      desktop,
      mobile,
      otherDevices: browserVisits.length - desktop - mobile,
      chartData: [...dailyMap].sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([, entry]) => entry),
    };
  }, [visitsInRange]);

  const source = useMemo(() => {
    const sources = aggregateVisitSources(visitsInRange.filter((visit) => visit.traffic === "browser"));
    if (stats.localhost) sources.push({ name: LOCALHOST_LABEL, value: stats.localhost, kind: "localhost" });
    return sources;
  }, [visitsInRange, stats.localhost]);
  const { geo, os, topCountry } = useMemo(() => {
    const locations = getVisitTrafficBreakdown(visitsInRange.filter((visit) => visit.traffic !== "localhost"), "country");
    const countries = locations.filter(({ name }) => !/^(?:localhost|local testing|unknown)$/i.test(name));
    return {
      geo: countries.slice(0, 8),
      os: getVisitTrafficBreakdown(visitsInRange, "os").map((entry, index) => ({
        ...entry,
        fill: PIE_COLORS[index % PIE_COLORS.length],
      })),
      topCountry: [...countries].sort((a, b) => b.browser - a.browser)
        .find(({ browser }) => browser > 0)?.name ?? "N/A",
    };
  }, [visitsInRange]);

  const timeRangeLabel = VISIT_TIME_RANGES.find((opt) => opt.value === timeRange)?.label || timeRange;
  const largestSource = Math.max(1, ...source.map(({ value }) => value));
  const browserBreakdown = [
    { label: "Desktop & Laptop", value: stats.desktop.toLocaleString(), Icon: Monitor },
    { label: "Mobile", value: stats.mobile.toLocaleString(), Icon: Smartphone },
    ...(stats.otherDevices ? [{ label: "Other / Unknown", value: stats.otherDevices.toLocaleString(), Icon: CircleHelp }] : []),
    { label: "Top Country", value: topCountry, Icon: Globe },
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
                {error ? "Offline" : hasSnapshot ? "Live" : "Connecting"}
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
          <span className="text-xs font-mono">Failed to connect to real-time stream.</span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="tactical-card min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="total-views-title">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="total-views-title" className="flex items-center gap-2 text-[11px] font-bold font-mono uppercase tracking-widest text-zinc-400">
                <Eye size={16} className="text-blue-400" aria-hidden="true" /> Total Views
              </h2>
              <span className="rounded border border-zinc-700/50 px-2 py-0.5 font-mono text-[10px] text-zinc-400">{timeRangeLabel}</span>
            </div>
            <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-zinc-100">{hasSnapshot ? stats.total.toLocaleString() : "—"}</p>
          </div>

          <div className="flex h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
            {TRAFFIC_SERIES.map(({ key, color }) => (
              <span key={key} style={{ backgroundColor: color, width: `${stats.total ? (stats[key] / stats.total) * 100 : 0}%` }} />
            ))}
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {TRAFFIC_SERIES.map(({ key, label, color }) => (
              <div key={key} className="min-w-0">
                <dt className="flex items-start gap-1.5 text-[10px] font-mono leading-tight text-zinc-400 sm:text-xs">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-100">{hasSnapshot ? stats[key].toLocaleString() : "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            Each visit belongs to one category. Localhost includes local testing and is excluded from Regular Visits.
            Hosting Network identifies a server provider’s IP, and VPN / Proxy identifies a detected VPN or proxy.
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
                <dd className="min-w-0 break-words text-right text-base font-bold font-mono tabular-nums text-zinc-100">{hasSnapshot ? value : "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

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
        ) : <p className="py-8 text-center font-mono text-xs text-zinc-400">No visits in this time range.</p>}
        <dl aria-label="Visit totals by operating system"
          className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-zinc-800 pt-4 sm:grid-cols-3 xl:grid-cols-6">
          {OS_PLATFORMS.map(({ name, description, Icon, color }) => {
            const count = os.reduce((total, entry) => (
              entry.name.toLowerCase() === name.toLowerCase() ? total + entry.total : total
            ), 0);
            return (
              <div key={name} className="flex min-w-0 items-start gap-2">
                <Icon size={16} className={`mt-0.5 shrink-0 ${color}`} aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="font-mono text-xs font-bold text-zinc-200">{name}</dt>
                  <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums leading-tight text-zinc-100">
                    {hasSnapshot ? count.toLocaleString() : "—"}
                  </dd>
                  <dd className="mt-0.5 text-[10px] leading-tight text-zinc-400">{description}</dd>
                </div>
              </div>
            );
          })}
        </dl>
      </section>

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
                    <Tooltip cursor={{ fill: "#27272a", opacity: 0.4 }} content={<TrafficBreakdownTooltip series={LOCATION_TRAFFIC_SERIES} />} />
                    {LOCATION_TRAFFIC_SERIES.map(({ key, label, color }) => (
                      <Bar key={key} dataKey={key} name={label} stackId="traffic" fill={color} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <TrafficBreakdownTable entries={geo} groupLabel="Location" series={LOCATION_TRAFFIC_SERIES} />
            </div>
          ) : <p className="py-8 text-center font-mono text-xs text-zinc-400">No visits in this time range.</p>}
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
                      <span className={`block h-full rounded-full ${kind ? "bg-zinc-500" : "bg-amber-500"}`}
                        style={{ width: `${(value / largestSource) * 100}%`, backgroundColor: kind === "localhost" ? TRAFFIC_COLORS.localhost : undefined }} />
                    </span>
                    <span className="col-start-2 row-start-1 text-right font-bold tabular-nums text-zinc-100 sm:col-start-3">{value.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
              {stats.localhost > 0 && (
                <p className="mt-4 text-xs text-zinc-400">Localhost is shown for comparison and counted separately from regular sources.</p>
              )}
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
      {payload?.vpnProxy > 0 && (
        <circle cx={elbowX} cy={payload.hosting > 0 ? y - 6 : y} r={3} fill={COLORS.vpnProxy} stroke="#18181b" strokeWidth={1} />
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

function TrafficBreakdownTooltip({ active, payload, series = TRAFFIC_SERIES }) {
  const entry = payload?.[0]?.payload;
  if (!active || !entry) return null;

  return (
    <div className="max-w-48 break-words rounded border border-zinc-700 bg-zinc-950 p-2 font-mono text-xs text-zinc-200 shadow-lg">
      <p className="mb-1 font-bold">{entry.name}</p>
      {series.map(({ key, label, color }) => (
        <p key={key} style={{ color }}>{entry[key].toLocaleString()} {label}</p>
      ))}
    </div>
  );
}

function TrafficBreakdownTable({ entries, groupLabel, series = TRAFFIC_SERIES }) {
  return (
    <table className="w-full table-fixed border-collapse text-left font-mono text-xs">
      <caption className="pb-2 text-left text-[11px] text-zinc-400">
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {series.map(({ key, label, short, color }) => (
            <span key={key} style={{ color }}>{short} = {label}</span>
          ))}
        </span>
      </caption>
      <thead className="border-b border-zinc-700 text-zinc-400">
        <tr>
          <th scope="col" className="pb-2 font-medium">{groupLabel}</th>
          {series.map(({ key, label, short, color }) => (
            <th key={key} scope="col" aria-label={label} className="w-[9%] pb-2 text-right font-medium" style={{ color }}>{short}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-800 text-zinc-200">
        {entries.map((entry) => (
          <tr key={entry.name}>
            <th scope="row" className="break-words py-2 pr-2 font-medium">
              {entry.fill && <span className="mr-2 inline-block size-2 rounded-sm" style={{ backgroundColor: entry.fill }} aria-hidden="true" />}
              {entry.name}
            </th>
            {series.map(({ key }) => (
              <td key={key} className="py-2 text-right tabular-nums">{entry[key].toLocaleString()}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
