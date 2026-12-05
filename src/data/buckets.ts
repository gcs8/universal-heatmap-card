import type {
  BucketInterval,
  BucketValue,
  BucketValueName,
  BucketWindow,
  DateRange,
  HistoryStateRow,
  MissingMode,
  StatisticsRow,
} from "../types";

const HOUR_MS = 3_600_000;

export const HISTORY_BUCKET_VALUES: readonly BucketValueName[] = [
  "mean", "min", "max", "last", "state", "sum", "delta", "change", "count",
];

export function statisticsPeriodForInterval(interval: BucketInterval): string {
  return interval;
}

export function statisticsTypeForValue(value: BucketValueName): string | null {
  if (value === "last") {
    return "state";
  }
  if (value === "sum") {
    // Recorder sum is cumulative; change is the total for this bucket.
    return "change";
  }
  if (["mean", "min", "max", "state", "change"].includes(value)) {
    return value;
  }
  return null;
}

function localMidnight(year: number, month: number, day: number): Date {
  if (year >= 0 && year < 100) {
    // The multi-argument Date constructor maps years 0–99 to 1900–1999.
    const boundary = new Date(2000, 0, 1);
    boundary.setFullYear(year, month, day);
    return boundary;
  }
  return new Date(year, month, day);
}

export function alignStart(date: Date, interval: BucketInterval): Date {
  if (interval === "hour" || interval === "5minute") {
    // Subtract elapsed time to stay in the same occurrence of a repeated hour.
    const minutes = interval === "hour" ? date.getMinutes() : date.getMinutes() % 5;
    return new Date(date.getTime() - minutes * 60_000 - date.getSeconds() * 1_000 - date.getMilliseconds());
  }

  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  switch (interval) {
    case "day":
      return localMidnight(year, month, day);
    case "week":
      return localMidnight(year, month, day - (date.getDay() + 6) % 7);
    case "month":
      return localMidnight(year, month, 1);
    default:
      throw new Error("Unsupported bucket.interval.");
  }
}

export function addInterval(date: Date, interval: BucketInterval): Date {
  switch (interval) {
    case "5minute":
      return new Date(date.getTime() + 5 * 60_000);
    case "hour":
      return new Date(date.getTime() + HOUR_MS);
    case "day":
      return localMidnight(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    case "week":
      return localMidnight(date.getFullYear(), date.getMonth(), date.getDate() + 7);
    case "month":
      return localMidnight(date.getFullYear(), date.getMonth() + 1, 1);
    default:
      throw new Error("Unsupported bucket.interval.");
  }
}

export function generateBucketWindows(range: DateRange, interval: BucketInterval): BucketWindow[];
export function generateBucketWindows(range: DateRange, interval: BucketInterval, maxCells: number): BucketWindow[] | null;
export function generateBucketWindows(
  range: DateRange,
  interval: BucketInterval,
  maxCells = Infinity,
): BucketWindow[] | null {
  const windows: BucketWindow[] = [];
  let cursor = alignStart(range.start, interval);

  while (cursor < range.end) {
    const next = addInterval(cursor, interval);
    if (!Number.isFinite(next.getTime()) || next.getTime() <= cursor.getTime()) {
      throw new Error("Bucket windows must advance to a later date.");
    }
    if (next > range.start) {
      if (windows.length + 1 > maxCells) return null;
      let start = new Date(cursor);
      if (
        windows.length === 0 &&
        interval === "hour" &&
        cursor.getTimezoneOffset() > range.start.getTimezoneOffset()
      ) {
        // Sub-hour spring-forward (e.g. +30 min): clamp only the first window's
        // start to the transition instant so subsequent windows stay on whole hours.
        const clamped = new Date(
          cursor.getTime() + (cursor.getTimezoneOffset() - range.start.getTimezoneOffset()) * 60_000,
        );
        if (clamped.getTime() <= range.start.getTime() && clamped.getTime() < next.getTime()) {
          start = clamped;
        }
      }
      windows.push({ start, end: new Date(next) });
    }
    cursor = next;
  }

  return windows;
}

export function emptyBuckets(
  windows: BucketWindow[],
  source: BucketValue["source"],
): BucketValue[] {
  return windows.map((window) => ({
    ...window,
    value: null,
    quality: "missing",
    source,
  }));
}

export function statisticsRowsToBuckets(
  windows: BucketWindow[],
  rows: StatisticsRow[],
  requestedValue: BucketValueName,
  missingMode: MissingMode,
  now = Date.now(),
): BucketValue[] {
  const statType = statisticsTypeForValue(requestedValue);
  const buckets = emptyBuckets(windows, "statistics");

  if (!statType) {
    return applyMissingMode(buckets, missingMode, now);
  }

  for (const row of rows) {
    if (row.start == null || row.start === "") {
      continue;
    }
    const rowStart = new Date(row.start);
    if (Number.isNaN(rowStart.getTime())) {
      continue;
    }
    const rawValue = row[statType as keyof StatisticsRow];
    if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
      continue;
    }
    const bucket = buckets[findBucketIndex(windows, rowStart)];
    if (bucket) {
      bucket.value = rawValue;
      bucket.quality = "ok";
    }
  }

  return applyMissingMode(buckets, missingMode, now);
}

export function historyRowsToBuckets(
  windows: BucketWindow[],
  rows: HistoryStateRow[],
  requestedValue: BucketValueName,
  missingMode: MissingMode,
  now = Date.now(),
): BucketValue[] {
  const valuesByBucket = windows.map(() => [] as Array<{ at: number; value: number }>);

  const isChange = requestedValue === "delta" || requestedValue === "change";
  const rangeStart = windows[0]?.start.getTime();
  let beforeRange: { at: number; value: number } | undefined;
  for (const row of rows) {
    if (typeof row.state !== "string" || row.state.trim() === "") {
      continue;
    }
    const value = Number(row.state);
    if (!Number.isFinite(value)) {
      continue;
    }
    const atRaw = row.last_changed || row.last_updated;
    if (!atRaw) {
      continue;
    }
    const at = new Date(atRaw).getTime();
    if (!Number.isFinite(at)) {
      continue;
    }
    const index = findBucketIndexByTimestamp(windows, at);
    if (index >= 0) {
      valuesByBucket[index]?.push({ at, value });
    } else if (isChange && rangeStart !== undefined && at < rangeStart &&
               (!beforeRange || at >= beforeRange.at)) {
      beforeRange = { at, value };
    }
  }

  let previousValue = beforeRange?.value;
  const buckets = windows.map((window, index) => {
    const values = valuesByBucket[index] ?? [];
    let value: number | null;
    if (isChange && values.length > 0) {
      values.sort((a, b) => a.at - b.at);
      const last = values[values.length - 1]!.value;
      value = finiteOrNull(last - (previousValue ?? values[0]!.value));
      previousValue = last;
    } else {
      value = aggregateValues(values, requestedValue);
    }
    return {
      ...window,
      value,
      quality: value === null ? ("missing" as const) : ("ok" as const),
      source: "history" as const,
    };
  });

  return applyMissingMode(buckets, missingMode, now);
}

export function applyMissingMode(
  buckets: BucketValue[],
  missingMode: MissingMode,
  now = Date.now(),
): BucketValue[] {
  if (missingMode === "empty") {
    return buckets;
  }

  let carried: number | null = null;
  return buckets.map((bucket) => {
    if (bucket.value !== null) {
      carried = bucket.value;
      return bucket;
    }
    // Only fill gaps in buckets that have started. Preserve observed values,
    // including future-dated rows, rather than treating filling as filtering.
    if (bucket.start.getTime() >= now) {
      return bucket;
    }
    if (missingMode === "zero") {
      return { ...bucket, value: 0, quality: "ok" };
    }
    if (missingMode === "carry_forward" && carried !== null) {
      return { ...bucket, value: carried, quality: "carried" };
    }
    return bucket;
  });
}

function aggregateValues(
  values: Array<{ at: number; value: number }>,
  requestedValue: BucketValueName,
): number | null {
  if (values.length === 0) {
    return null;
  }

  switch (requestedValue) {
    case "min":
    case "max": {
      const compare = requestedValue === "min" ? Math.min : Math.max;
      let extreme = values[0]!.value;
      for (const sample of values) {
        extreme = compare(extreme, sample.value);
      }
      return extreme;
    }
    case "last":
    case "state": {
      const latest = values.reduce((selected, sample) =>
        sample.at >= selected.at ? sample : selected,
      );
      return latest.value;
    }
    case "sum":
      return finiteOrNull(values.reduce((total, sample) => total + sample.value, 0));
    case "count":
      return values.length;
    case "mean":
      return finiteOrNull(values.reduce((total, sample) => total + sample.value, 0) / values.length);
    default:
      return null;
  }
}

function finiteOrNull(value: number): number | null {
  return Number.isFinite(value) ? value : null;
}

function findBucketIndex(windows: BucketWindow[], at: Date): number {
  return findBucketIndexByTimestamp(windows, at.getTime());
}

function findBucketIndexByTimestamp(windows: BucketWindow[], at: number): number {
  let low = 0;
  let high = windows.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const window = windows[mid];
    if (!window) {
      return -1;
    }
    if (at < window.start.getTime()) {
      high = mid - 1;
    } else if (at >= window.end.getTime()) {
      low = mid + 1;
    } else {
      return mid;
    }
  }

  return -1;
}
