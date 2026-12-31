import { localDateKey } from "./timestamp.js";

const DAY_MS = 24 * 60 * 60 * 1000;
export const VISITOR_MONTHS = Array.from({ length: 12 }, (_, month) => ({
  value: String(month + 1).padStart(2, "0"),
  label: new Date(2000, month, 1).toLocaleString(undefined, { month: "long" }),
}));

export function createVisitorDateMatcher(filters, now = new Date()) {
  const { dateRange, startDate, endDate, exactDate, year, calendarMonth } = filters;
  if (dateRange === "all") return () => true;
  const today = localDateKey(now);
  const days = dateRange === "week" ? 7 : 30;
  const cutoff = now.getTime() - days * DAY_MS;

  return (date) => {
    if (!Number.isFinite(date?.getTime())) return false;
    const key = localDateKey(date);
    switch (dateRange) {
      case "today":
        return key === today;
      case "week":
      case "month":
        return date.getTime() >= cutoff && date <= now;
      case "exact":
        return key === exactDate;
      case "calendar-month":
        return Boolean(year && calendarMonth) && key.startsWith(`${year}-${calendarMonth}-`);
      case "calendar-year":
        return Boolean(year) && String(date.getFullYear()) === year;
      case "custom":
        return Boolean(startDate || endDate) && (!startDate || key >= startDate) && (!endDate || key <= endDate);
      default:
        return false;
    }
  };
}
