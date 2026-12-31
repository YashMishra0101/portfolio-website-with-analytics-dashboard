import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { getVisitLocation } from "../utils/visitSources";

const COUNTDOWN_SECONDS = 10;

export default function VisitDeleteDialog({ ids, visit, onCancel, onDelete }) {
  const dialog = useRef(null);
  const timer = useRef(null);
  const interval = useRef(null);
  const started = useRef(false);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const deleting = secondsLeft === 0;
  const label = ids.length === 1 ? "1 visit" : `${ids.length} visits`;

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => {
      clearTimeout(timer.current);
      clearInterval(interval.current);
      element.close();
    };
  }, []);

  useEffect(() => {
    function cancelOnExit() {
      clearTimeout(timer.current);
      clearInterval(interval.current);
      onCancel();
    }
    window.addEventListener("pagehide", cancelOnExit);
    return () => window.removeEventListener("pagehide", cancelOnExit);
  }, [onCancel]);

  function cancel() {
    clearTimeout(timer.current);
    clearInterval(interval.current);
    onCancel();
  }

  function startCountdown() {
    if (started.current) return;
    started.current = true;
    const deadline = Date.now() + COUNTDOWN_SECONDS * 1000;
    setSecondsLeft(COUNTDOWN_SECONDS);
    interval.current = setInterval(() => {
      setSecondsLeft(Math.max(1, Math.ceil((deadline - Date.now()) / 1000)));
    }, 200);
    timer.current = setTimeout(() => {
      clearInterval(interval.current);
      setSecondsLeft(0);
      void onDelete(ids);
    }, COUNTDOWN_SECONDS * 1000);
  }

  return (
    <dialog ref={dialog} aria-labelledby="visit-delete-title" aria-describedby="visit-delete-summary"
      onCancel={(event) => { event.preventDefault(); if (!deleting) cancel(); }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm border border-red-500/50 bg-zinc-900 p-4 text-zinc-100 backdrop:bg-black/80">
      <h2 id="visit-delete-title" className="mb-3 flex items-center gap-2 text-sm font-bold uppercase">
        <AlertTriangle className="text-red-500" size={18} aria-hidden="true" />
        Confirm deletion
      </h2>
      <p id="visit-delete-summary" className="mb-3 text-xs text-zinc-300">
        Are you sure you want to permanently delete {label}?
      </p>
      {visit && <p className="mb-3 text-xs text-zinc-400">{getVisitLocation(visit)} · {visit.ip || "Unknown IP"}</p>}
      <p role="status" className="mb-4 text-xs text-zinc-400">
        {deleting ? `Deleting ${label}…`
          : secondsLeft !== null ? `Deleting in ${secondsLeft} s. You can still cancel.`
            : "A 10-second countdown starts after you confirm."}
      </p>
      <div className="flex gap-2">
        <button type="button" autoFocus onClick={cancel} disabled={deleting}
          className="flex-1 border border-zinc-700 bg-zinc-800 px-3 py-2 text-[10px] font-bold uppercase text-zinc-200 disabled:opacity-40">
          Cancel
        </button>
        {secondsLeft === null && (
          <button type="button" onClick={startCountdown}
            className="flex flex-1 items-center justify-center gap-1 border border-red-500 bg-red-600 px-3 py-2 text-[10px] font-bold uppercase text-white">
            <Trash2 size={12} aria-hidden="true" /> Start countdown
          </button>
        )}
      </div>
    </dialog>
  );
}
