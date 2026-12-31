import { useRef } from "react";
import { ChevronDown, EyeOff, Shield } from "lucide-react";

const FIELDS = [
  ["email", "Email addresses"],
  ["ip", "IP addresses"],
  ["location", "Locations"],
];

export default function SessionPrivacyControls({ visible, onToggle, onHideAll }) {
  const disclosure = useRef(null);
  const summary = useRef(null);
  const visibleCount = FIELDS.filter(([field]) => visible[field]).length;

  return (
    <details ref={disclosure} className="relative z-10"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && disclosure.current.open) {
          disclosure.current.open = false;
          summary.current.focus();
        }
      }}>
      <summary ref={summary} className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-sm border border-zinc-700 bg-zinc-900 px-2.5 font-mono text-xs focus-visible:outline-2 focus-visible:outline-emerald-400">
        {visibleCount ? <Shield size={13} className="text-amber-400" aria-hidden="true" />
          : <EyeOff size={13} className="text-emerald-400" aria-hidden="true" />}
        <span className="font-semibold text-zinc-200">Privacy</span>
        <span className={visibleCount ? "text-amber-300" : "text-zinc-400"}>
          {visibleCount ? `${visibleCount} visible` : "Details hidden"}
        </span>
        <ChevronDown size={12} className="text-zinc-400" aria-hidden="true" />
      </summary>
      <div className="absolute left-0 top-full mt-1 w-60 rounded-sm border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-200 shadow-xl sm:left-auto sm:right-0">
        <fieldset>
          <legend className="mb-1 font-semibold">Show private details</legend>
          {FIELDS.map(([field, label]) => (
            <label key={field} className="flex min-h-9 cursor-pointer items-center justify-between gap-3 border-b border-zinc-800">
              {label}
              <input type="checkbox" checked={visible[field]}
                className="size-4 accent-emerald-400 scheme-dark"
                onChange={(event) => onToggle(field, event.target.checked)} />
            </label>
          ))}
        </fieldset>
        <button type="button" disabled={visibleCount === 0} onClick={onHideAll}
          className="mt-2 w-full border border-zinc-700 px-3 py-2 font-semibold enabled:hover:bg-zinc-800 disabled:text-zinc-500">
          Hide all
        </button>
      </div>
    </details>
  );
}
