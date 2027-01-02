import { dateTimeFormat } from "./locale";
import type { BucketInterval } from "./types";

const dateOptions = {
  day: { month: "short", day: "numeric", calendar: "gregory" },
  hour: { month: "short", day: "numeric", hour: "numeric", calendar: "gregory" },
  hourOnly: { hour: "numeric" },
  minute: { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", calendar: "gregory" },
  monthYear: { month: "short", year: "numeric", calendar: "gregory" },
  year: { year: "2-digit", calendar: "gregory" },
  weekday: { weekday: "short" },
  month: { month: "short", calendar: "gregory" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function dateFormat(locale: string | undefined, variant: keyof typeof dateOptions): Intl.DateTimeFormat {
  const key = locale === undefined ? variant : `${variant}:${locale}`;
  let format = dateFormats.get(key);
  if (!format) {
    format = dateTimeFormat(locale, dateOptions[variant]);
    if (dateFormats.size >= 32) dateFormats.clear();
    dateFormats.set(key, format);
  }
  return format;
}

export function formatBucketDate(
  date: Date,
  interval: BucketInterval,
  locale?: string,
): string {
  if (Number.isNaN(date.getTime())) return "";
  const variant =
    interval === "month"
      ? "monthYear"
      : interval === "5minute"
        ? "minute"
        : interval === "hour"
          ? "hour"
          : "day";
  return dateFormat(locale, variant).format(date);
}

export function formatRowStart(
  date: Date,
  interval: BucketInterval,
  locale?: string,
): string {
  if (Number.isNaN(date.getTime())) return "";
  const variant = interval === "month" ? "year" : interval === "5minute" ? "minute" : "day";
  return dateFormat(locale, variant).format(date);
}

export function formatHourTick(date: Date, locale?: string): string {
  const parts = dateFormat(locale, "hourOnly").formatToParts(date);
  let label = "";
  for (const part of parts) {
    if (part.type === "hour" || part.type === "dayPeriod") {
      label += part.value.toLowerCase().replace(/\s/g, "");
    }
  }
  return label;
}

export function axisLabelsForInterval(interval?: BucketInterval): { x: string; y: string } {
  switch (interval) {
    case "5minute":
      return {
        x: "elapsed time within each 4-hour row",
        y: "local date and row start time",
      };
    case "hour":
      return { x: "time of day", y: "date" };
    case "day":
      return { x: "day of week", y: "week row" };
    case "week":
      return { x: "week", y: "period row" };
    case "month":
      return { x: "month", y: "period row" };
    default:
      return { x: "bucket", y: "row" };
  }
}

export interface AxisTick {
  col: number;
  label: string;
  align: "left" | "center" | "right";
}

export function fiveMinuteElapsedTicks(): AxisTick[] {
  const columns = [0, 12, 24, 36, 47];
  return columns.map((col, index) => ({
    col,
    label: formatElapsedMinutes(col * 5),
    align: index === 0 ? "left" : index === columns.length - 1 ? "right" : "center",
  }));
}

/** Short weekday names for a Monday-first week, in the given locale. */
export function weekdayTickLabels(locale?: string): AxisTick[] {
  const format = dateFormat(locale, "weekday");
  // Monday, January 1, 2024 anchors a fixed Monday-first week.
  return Array.from({ length: 7 }, (_, col) => ({
    col,
    label: format.format(new Date(2024, 0, 1 + col)),
    align: "center" as const,
  }));
}

/** Short month names at the monthly grid's tick columns, in the given locale. */
export function monthTickLabels(locale?: string): AxisTick[] {
  // Bucket columns use Date.getMonth(), even when the locale requests another calendar.
  const format = dateFormat(locale, "month");
  const columns = [0, 3, 6, 9, 11];
  return columns.map((col, index) => ({
    col,
    label: format.format(new Date(2024, col, 1)),
    align: index === 0 ? "left" : index === columns.length - 1 ? "right" : "center",
  }));
}

function formatElapsedMinutes(minutes: number): string {
  if (minutes === 0) {
    return "0h";
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `+${hours}h${remainder === 0 ? "" : `${remainder}m`}`;
}
