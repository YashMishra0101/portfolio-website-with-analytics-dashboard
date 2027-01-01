import { useState, useMemo } from "react";
import { doc, writeBatch } from "firebase/firestore";
import { db, auth } from "../firebase";
import { formatTimestamp } from "../utils/timestamp";
import { getVisitLocation, getVisitSource } from "../utils/visitSources";
import { VISIT_TRAFFIC } from "../utils/visitTraffic";
import { createVisitorDateMatcher, VISITOR_MONTHS } from "../utils/visitorDateFilters";
import VisitDeleteDialog from "../components/VisitDeleteDialog";
import VisitTrafficBadge from "../components/VisitTrafficBadge";
import useDashboardVisits from "../hooks/useDashboardVisits";
import {
    Trash2,
    AlertTriangle,
    CheckCircle,
    Shield,
    Filter,
    Calendar,
    Globe,
    Monitor,
    Link2,
    ChevronDown,
    RotateCcw,
} from "lucide-react";

const DEFAULT_FILTERS = {
    dateRange: "all",
    startDate: "",
    endDate: "",
    exactDate: "",
    year: "",
    calendarMonth: "",
    country: "all",
    os: "all",
    source: "all",
    traffic: "all",
    ip: "",
};

const trafficBorder = {
    browser: "border-l-emerald-700 hover:border-l-emerald-500",
    bot: "border-l-amber-600",
    unknown: "border-l-zinc-700",
    hosting: "border-l-violet-500",
    vpnProxy: "border-l-sky-500",
    localhost: "border-l-pink-500",
};

const filterControlClass = "w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none";
const DELETE_BATCH_SIZE = 400;

export default function VisitorManagement() {
    const { visitsInRange, error } = useDashboardVisits("Total");
    const streamError = Boolean(error);
    const visits = useMemo(() => visitsInRange.map((visit) => ({
        ...visit,
        source: getVisitSource(visit),
    })), [visitsInRange]);
    const [selectedVisitors, setSelectedVisitors] = useState(new Set());
    const [deleteResult, setDeleteResult] = useState(null);
    const [deleteRequest, setDeleteRequest] = useState(null);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState(DEFAULT_FILTERS);

    const filterOptions = useMemo(() => {
        const countries = [...new Set(visits.filter((v) => v.traffic !== "localhost").map((v) => v.country).filter(Boolean))].sort();
        const osList = [...new Set(visits.map((v) => v.os).filter(Boolean))].sort();
        const sources = [...new Set(visits.map((v) => v.source))].sort();
        const years = [...new Set(visits.map((v) => v.createdAt?.getFullYear()).filter(Number.isFinite))].sort((a, b) => b - a);
        return { countries, osList, sources, years };
    }, [visits]);

    const filteredVisits = useMemo(() => {
        const matchesDate = createVisitorDateMatcher(filters);
        const ipSearch = filters.ip.trim().toLowerCase();
        return visits.filter((v) =>
            matchesDate(v.createdAt) &&
            (filters.country === "all" || (v.traffic !== "localhost" && v.country === filters.country)) &&
            (filters.os === "all" || v.os === filters.os) &&
            (filters.source === "all" || v.source === filters.source) &&
            (filters.traffic === "all" || v.traffic === filters.traffic) &&
            (!ipSearch || v.ip?.toLowerCase().includes(ipSearch))
        );
    }, [visits, filters]);

    const filteredSelection = filteredVisits.filter((visit) => selectedVisitors.has(visit.id));
    const allFilteredSelected = filteredVisits.length > 0 && filteredSelection.length === filteredVisits.length;
    const activeFiltersCount = [filters.dateRange, filters.country, filters.os, filters.source, filters.traffic]
        .filter((value) => value !== "all").length + Number(Boolean(filters.ip.trim()));

    function updateFilter(field, value) {
        setFilters((previous) => ({ ...previous, [field]: value }));
        setSelectedVisitors(new Set());
    }

    function resetFilters() {
        setFilters(DEFAULT_FILTERS);
        setSelectedVisitors(new Set());
    }

    function toggleSelectVisitor(id) {
        setSelectedVisitors((previous) => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function selectAllFiltered() {
        setSelectedVisitors(new Set(filteredVisits.map(({ id }) => id)));
    }

    function requestDelete(ids, visit) {
        setDeleteResult(null);
        setDeleteRequest({ ids, visit, user: auth.currentUser });
    }

    async function deleteVisits(ids) {
        let deletedCount = 0;
        try {
            for (let index = 0; index < ids.length; index += DELETE_BATCH_SIZE) {
                if (!deleteRequest.user || auth.currentUser !== deleteRequest.user) {
                    throw new Error("Dashboard session changed");
                }
                const batch = writeBatch(db);
                for (const id of ids.slice(index, index + DELETE_BATCH_SIZE)) {
                    batch.delete(doc(db, "visits", id));
                }
                await batch.commit();
                deletedCount += Math.min(DELETE_BATCH_SIZE, ids.length - index);
            }
            setDeleteResult({ success: true, message: `Deleted ${deletedCount} visit(s).` });
        } catch (error) {
            console.error("Error deleting visits:", error);
            setDeleteResult({
                success: false,
                message: deletedCount
                    ? `Deleted ${deletedCount} of ${ids.length} visits. Deletion stopped before the next batch completed.`
                    : "Could not confirm deletion. Check the visitor list before retrying.",
            });
        } finally {
            const completed = new Set(ids.slice(0, deletedCount));
            setSelectedVisitors((previous) => new Set([...previous].filter((id) => !completed.has(id))));
            setDeleteRequest(null);
        }
    }

    return (
        <div className="space-y-2.5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 pb-1">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="tactical-header text-sm md:text-base tracking-normal md:tracking-widest">Visitor Management</h1>
                        <span className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 text-zinc-400 text-[10px] font-mono">
                            Total Visitors: <span className="text-zinc-200 font-bold">{visits.length}</span>
                        </span>
                    </div>
                    <p className="text-zinc-600 text-[9px] font-mono uppercase">Admin Only - Delete Visitors</p>
                </div>
                <div className="flex gap-1.5 items-center flex-wrap">
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        aria-expanded={showFilters}
                        className={`flex gap-1 items-center px-2 py-1 border text-[9px] font-bold uppercase tracking-widest transition-all ${showFilters || activeFiltersCount > 0
                            ? "bg-amber-900/20 border-amber-500/50 text-amber-400"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                            }`}
                    >
                        <Filter size={10} />
                        Filters
                        {activeFiltersCount > 0 && (
                            <span className="px-1 py-0.5 bg-amber-500 text-black text-[7px] font-bold">{activeFiltersCount}</span>
                        )}
                        <ChevronDown size={10} className={`transition-transform ${showFilters ? "rotate-180" : ""}`} />
                    </button>
                    <div className="flex gap-1 items-center px-1.5 py-0.5 bg-red-900/10 border border-red-900/30 text-red-500 text-[9px] font-bold uppercase tracking-widest">
                        <Shield size={10} />
                        Admin
                    </div>
                </div>
            </div>

            {/* Filters */}
            {showFilters && (
                <div className="p-3 bg-zinc-900/50 border border-zinc-800 text-[10px]">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-1">
                            <Filter size={10} /> Filter Visitors
                        </h3>
                        <button onClick={resetFilters} className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300">
                            <RotateCcw size={10} /> Reset
                        </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                        <div>
                            <label className="flex items-center gap-1 text-zinc-500 uppercase tracking-widest mb-1">
                                <Calendar size={8} /> Date range
                            </label>
                            <select
                                aria-label="Date range"
                                value={filters.dateRange}
                                onChange={(e) => updateFilter("dateRange", e.target.value)}
                                className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none"
                            >
                                <option value="all">All Time</option>
                                <option value="today">Today</option>
                                <option value="week">Last 7 Days</option>
                                <option value="month">Last 30 Days</option>
                                <option value="exact">Specific Date</option>
                                <option value="calendar-month">Calendar Month</option>
                                <option value="calendar-year">Calendar Year</option>
                                <option value="custom">Custom Range</option>
                            </select>
                        </div>
                        {filters.dateRange === "exact" && (
                            <label className="block text-zinc-500 uppercase tracking-widest">
                                Date
                                <input type="date" value={filters.exactDate}
                                    onChange={(event) => updateFilter("exactDate", event.target.value)}
                                    className={`mt-1 ${filterControlClass}`} />
                            </label>
                        )}
                        {["calendar-month", "calendar-year"].includes(filters.dateRange) && (
                            <div>
                                <label htmlFor="visit-filter-year" className="block text-zinc-500 uppercase tracking-widest">Year</label>
                                <select id="visit-filter-year" value={filters.year} onChange={(event) => updateFilter("year", event.target.value)}
                                    className={`mt-1 ${filterControlClass}`}>
                                    <option value="">Choose a year</option>
                                    {filterOptions.years.map((year) => <option key={year} value={year}>{year}</option>)}
                                </select>
                            </div>
                        )}
                        {filters.dateRange === "calendar-month" && (
                            <div>
                                <label htmlFor="visit-filter-month" className="block text-zinc-500 uppercase tracking-widest">Month</label>
                                <select id="visit-filter-month" value={filters.calendarMonth} onChange={(event) => updateFilter("calendarMonth", event.target.value)}
                                    className={`mt-1 ${filterControlClass}`}>
                                    <option value="">Choose a month</option>
                                    {VISITOR_MONTHS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                                </select>
                            </div>
                        )}
                        {filters.dateRange === "custom" && (
                            <>
                                <div>
                                    <label className="text-zinc-500 uppercase tracking-widest mb-1 block">Start</label>
                                    <input type="date" aria-label="Start date" value={filters.startDate} onChange={(e) => updateFilter("startDate", e.target.value)}
                                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none" />
                                </div>
                                <div>
                                    <label className="text-zinc-500 uppercase tracking-widest mb-1 block">End</label>
                                    <input type="date" aria-label="End date" value={filters.endDate} onChange={(e) => updateFilter("endDate", e.target.value)}
                                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none" />
                                </div>
                            </>
                        )}
                        <div>
                            <label className="flex items-center gap-1 text-zinc-500 uppercase tracking-widest mb-1">
                                <Globe size={8} /> Country
                            </label>
                            <select aria-label="country" value={filters.country} onChange={(e) => updateFilter("country", e.target.value)}
                                className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none">
                                <option value="all">All</option>
                                {filterOptions.countries.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="flex items-center gap-1 text-zinc-500 uppercase tracking-widest mb-1">
                                <Monitor size={8} /> OS
                            </label>
                            <select aria-label="os" value={filters.os} onChange={(e) => updateFilter("os", e.target.value)}
                                className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none">
                                <option value="all">All</option>
                                {filterOptions.osList.map((o) => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="flex items-center gap-1 text-zinc-500 uppercase tracking-widest mb-1">
                                <Link2 size={8} /> Source
                            </label>
                            <select aria-label="source" value={filters.source} onChange={(e) => updateFilter("source", e.target.value)}
                                className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none">
                                <option value="all">All</option>
                                {filterOptions.sources.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="visit-filter-traffic" className="flex items-center gap-1 text-zinc-500 uppercase tracking-widest mb-1">
                                <Filter size={8} aria-hidden="true" /> Traffic type
                            </label>
                            <select id="visit-filter-traffic" value={filters.traffic} onChange={(e) => updateFilter("traffic", e.target.value)}
                                className={filterControlClass}>
                                <option value="all">All Types</option>
                                {Object.entries(VISIT_TRAFFIC).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-zinc-500 uppercase tracking-widest mb-1 block">IP Search</label>
                            <input type="text" aria-label="IP search" value={filters.ip} onChange={(e) => updateFilter("ip", e.target.value)}
                                placeholder="192.168..." className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-300 text-[10px] font-mono focus:border-amber-500/50 focus:outline-none placeholder:text-zinc-700" />
                        </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-zinc-800 flex items-center justify-between">
                        <p className="text-zinc-500 font-mono">
                            Showing <span className="text-amber-400 font-bold">{filteredVisits.length}</span> of {visits.length}
                        </p>
                    </div>
                </div>
            )}

            {/* Result Notification */}
            {deleteResult && (
                <div role="status" className={`p-2 border flex items-center gap-2 text-[11px] ${deleteResult.success ? "bg-emerald-900/20 border-emerald-500/30 text-emerald-400" : "bg-red-900/20 border-red-500/30 text-red-400"}`}>
                    {deleteResult.success ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                    <span className="font-mono">{deleteResult.message}</span>
                </div>
            )}

            {streamError && (
                <p role="alert" className="tactical-card p-3 text-xs text-amber-400">The visitor feed is unavailable.</p>
            )}

            {filteredSelection.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border border-zinc-800 bg-zinc-900 p-2">
                    <span role="status" className="text-[11px] font-mono text-zinc-400">{filteredSelection.length} selected</span>
                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                        {!allFilteredSelected && (
                            <button type="button" onClick={selectAllFiltered} disabled={streamError}
                                className="cursor-pointer border border-zinc-700 bg-zinc-800 px-2 py-1 text-[10px] font-bold text-zinc-200 hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-40">
                                Select all matching ({filteredVisits.length})
                            </button>
                        )}
                        <button type="button" onClick={() => setSelectedVisitors(new Set())}
                            className="cursor-pointer border border-zinc-700 bg-zinc-800 px-2 py-1 text-[10px] font-bold text-zinc-200 hover:border-zinc-500">
                            Unselect all
                        </button>
                        <button type="button" onClick={() => requestDelete(filteredSelection.map(({ id }) => id))}
                            disabled={streamError}
                            className="flex cursor-pointer items-center gap-1 border border-red-500/50 bg-red-900/30 px-2 py-1 text-[10px] font-bold text-red-400 disabled:cursor-not-allowed disabled:opacity-40">
                            <Trash2 size={10} aria-hidden="true" /> Delete selected
                        </button>
                    </div>
                </div>
            )}

            {deleteRequest && (
                <VisitDeleteDialog ids={deleteRequest.ids} visit={deleteRequest.visit}
                    onCancel={() => setDeleteRequest(null)} onDelete={deleteVisits} />
            )}

            {/* Visitor Cards */}
            <div className="space-y-2">
                {filteredVisits.map((v) => (
                    <div
                        key={v.id}
                        className={`tactical-card px-3 py-2.5 border-l-2 transition-colors ${selectedVisitors.has(v.id) ? "border-l-amber-500 bg-amber-500/5" : trafficBorder[v.traffic]
                            }`}
                    >
                        {/* Row 1: Checkbox + Delete + Date-Time | Location | IP Address */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
                            {/* Date-Time with controls */}
                            <div className="flex items-start gap-2">
                                <button
                                    type="button"
                                    aria-label={`Select visit at ${formatTimestamp(v.timestamp)}`}
                                    aria-pressed={selectedVisitors.has(v.id)}
                                    disabled={streamError}
                                    onClick={() => toggleSelectVisitor(v.id)}
                                    className={`w-4 h-4 border flex items-center justify-center shrink-0 mt-0.5 ${selectedVisitors.has(v.id) ? "bg-amber-500 border-amber-500" : "bg-zinc-900 border-zinc-700 hover:border-zinc-500"
                                        }`}
                                >
                                    {selectedVisitors.has(v.id) && <CheckCircle size={10} className="text-black" />}
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Delete visit at ${formatTimestamp(v.timestamp)}`}
                                    disabled={streamError}
                                    onClick={() => requestDelete([v.id], v)}
                                    className="p-1 bg-red-900/20 border border-red-900/50 text-red-500 hover:bg-red-900/40 shrink-0"
                                >
                                    <Trash2 size={10} />
                                </button>
                                <div className="min-w-0">
                                    <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Date & Time</p>
                                    <p className="text-zinc-400 text-[11px] font-mono">{formatTimestamp(v.timestamp)}</p>
                                    <div className="mt-1"><VisitTrafficBadge visit={v} /></div>
                                </div>
                            </div>

                            {/* Location */}
                            <div>
                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Location</p>
                                <p className="text-zinc-300 text-[11px]">{getVisitLocation(v)}</p>
                            </div>

                            {/* IP Address */}
                            <div>
                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">IP Address</p>
                                <div className="flex items-center gap-1">
                                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse shrink-0"></div>
                                    <span className="min-w-0 break-all text-emerald-400 text-[11px] font-mono font-semibold">{v.ip}</span>
                                </div>
                            </div>
                        </div>

                        {/* Row 2: Platform | Source | Visitor ID */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-800/40">
                            <div>
                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Platform</p>
                                <p className="text-zinc-300 text-[11px] font-mono">{v.os}</p>
                            </div>
                            <div>
                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Source</p>
                                <p className="text-zinc-400 text-[11px] break-all">{v.source}</p>
                            </div>
                            <div>
                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest mb-0.5">Visitor ID</p>
                                <p className="text-zinc-500 text-[10px] font-mono break-all">{v.visitorId}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State */}
            {filteredVisits.length === 0 && (
                <div className="tactical-card p-5 text-center">
                    <p className="text-zinc-500 text-[11px] font-mono">
                        {visits.length === 0 ? "No visitor records found" : "No visitors match filters"}
                    </p>
                    {activeFiltersCount > 0 && (
                        <button onClick={resetFilters} className="mt-2 px-3 py-1 bg-zinc-800 border border-zinc-700 text-zinc-400 text-[9px] font-bold uppercase">
                            Clear Filters
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
