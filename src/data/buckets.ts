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

export function alignStart(date: Date, interval: BucketInterval): Date {
  const aligned = new Date(date);
  aligned.setMilliseconds(0);
  aligned.setSeconds(0);

  if (interval !== "5minute") {
    aligned.setMinutes(0);
  } else {
    aligned.setMinutes(Math.floor(aligned.getMinutes() / 5) * 5);
  }
  if (interval === "day" || interval === "week" || interval === "month") {
    aligned.setHours(0, 0, 0, 0);
  }
  if (interval === "week") {
    const day = aligned.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    aligned.setDate(aligned.getDate() + diff);
  }
  if (interval === "month") {
    aligned.setDate(1);
  }

  return aligned;
}

export function addInterval(date: Date, interval: BucketInterval): Date {
  const next = new Date(date);
  switch (interval) {
    case "5minute":
      next.setTime(next.getTime() + 5 * 60_000);
      return next;
    case "hour":
      // Advance by an absolute elapsed hour so DST transitions keep every
      // bucket: setHours() would repeat or skip the transition hour.
      next.setTime(next.getTime() + HOUR_MS);
      return next;
    case "day":
      next.setDate(next.getDate() + 1);
      return next;
    case "week":
      next.setDate(next.getDate() + 7);
      return next;
    case "month":
      next.setMonth(next.getMonth() + 1);
      return next;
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
      windows.push({ start: new Date(cursor), end: new Date(next) });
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
    const rowStart = row.start ? new Date(row.start) : undefined;
    if (!rowStart || Number.isNaN(rowStart.getTime())) {
      continue;
    }
    const index = findBucketIndex(windows, rowStart);
    if (index < 0) {
      continue;
    }
    const window = windows[index];
    if (!window) {
      continue;
    }
    const rawValue = row[statType as keyof StatisticsRow];
    const value = typeof rawValue === "number" ? rawValue : null;
    buckets[index] = {
      ...window,
      value,
      quality: value === null ? "missing" : "ok",
      source: "statistics",
    };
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

  for (const row of rows) {
    const value = Number(row.state);
    if (!Number.isFinite(value)) {
      continue;
    }
    const atRaw = row.last_changed ?? row.last_updated;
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
    }
  }

  const buckets = windows.map((window, index) => {
    const values = valuesByBucket[index] ?? [];
    const value = aggregateValues(values, requestedValue);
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
      return Math.min(...values.map((sample) => sample.value));
    case "max":
      return Math.max(...values.map((sample) => sample.value));
    case "last":
    case "state": {
      const latest = values.reduce((selected, sample) =>
        sample.at >= selected.at ? sample : selected,
      );
      return latest.value;
    }
    case "sum":
      return values.reduce((total, sample) => total + sample.value, 0);
    case "delta":
    case "change": {
      const sorted = [...values].sort((a, b) => a.at - b.at);
      const first = sorted[0]?.value;
      const last = sorted[sorted.length - 1]?.value;
      return first === undefined || last === undefined ? null : last - first;
    }
    case "count":
      return values.length;
    case "mean":
    default:
      return values.reduce((total, sample) => total + sample.value, 0) / values.length;
  }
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
