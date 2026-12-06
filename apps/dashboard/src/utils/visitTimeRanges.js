import { useState } from "react";

export const VISIT_TIME_RANGES = [
  { value: "Total", label: "All Time", buttonLabel: "Total Interaction" },
  { value: "24h", label: "24 Hours" },
  { value: "7d", label: "7 Days", days: 7 },
  { value: "15d", label: "15 Days", days: 15 },
  { value: "30d", label: "30 Days", days: 30 },
  { value: "3m", label: "3 Months", months: 3 },
  { value: "6m", label: "6 Months", months: 6 },
  { value: "1y", label: "1 Year", years: 1 },
];

export function getVisitRangeStart(value, now = new Date()) {
  const range = VISIT_TIME_RANGES.find((option) => option.value === value);
  const start = new Date(now);
  if (value === "24h") return new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (range?.days) start.setDate(start.getDate() - range.days);
  else if (range?.months) start.setMonth(start.getMonth() - range.months);
  else if (range?.years) start.setFullYear(start.getFullYear() - range.years);
  else return null;
  return start;
}

export function useVisitTimeRange(page) {
  const storageKey = `dashboard:${page}:visit-time-range`;
  const [range, setRange] = useState(() => {
    const saved = sessionStorage.getItem(storageKey);
    return VISIT_TIME_RANGES.some(({ value }) => value === saved) ? saved : "Total";
  });

  function selectRange(value) {
    setRange(value);
    sessionStorage.setItem(storageKey, value);
  }

  return [range, selectRange];
}
