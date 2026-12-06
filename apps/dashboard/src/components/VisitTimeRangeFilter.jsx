import { VISIT_TIME_RANGES } from "../utils/visitTimeRanges";

export default function VisitTimeRangeFilter({ label, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex bg-zinc-950/50 border border-zinc-800/50 rounded-sm p-1 overflow-x-auto max-w-full gap-0.5 backdrop-blur-sm">
      {VISIT_TIME_RANGES.map((range) => (
        <button
          key={range.value}
          type="button"
          title={range.label}
          aria-pressed={value === range.value}
          onClick={() => onChange(range.value)}
          className={`px-3 py-1 text-[10px] font-mono uppercase transition-all whitespace-nowrap border ${
            value === range.value
              ? "bg-emerald-600/90 text-white font-bold border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
              : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 border-transparent hover:border-zinc-700"
          }`}
        >
          {range.buttonLabel ?? range.value}
        </button>
      ))}
    </div>
  );
}
