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
  const startMs = range.start.getTime();
  let cursor = alignStart(range.start, interval);
  let cursorMs = cursor.getTime();

  while (cursorMs < range.end.getTime()) {
    const next = addInterval(cursor, interval);
    const nextMs = next.getTime();
    if (!Number.isFinite(nextMs) || nextMs <= cursorMs) {
      throw new Error("Bucket windows must advance to a later date.");
    }
    if (nextMs > startMs) {
      if (windows.length + 1 > maxCells) return null;
      let start = cursor;
      if (
        windows.length === 0 &&
        interval === "hour" &&
        cursor.getTimezoneOffset() > range.start.getTimezoneOffset()
      ) {
        // Sub-hour spring-forward (e.g. +30 min): clamp only the first window's
        // start to the transition instant so subsequent windows stay on whole hours.
        const clamped = new Date(
          cursorMs + (cursor.getTimezoneOffset() - range.start.getTimezoneOffset()) * 60_000,
        );
        if (clamped.getTime() <= startMs && clamped.getTime() < nextMs) {
          start = clamped;
        }
      }
      windows.push({ start, end: next });
    }
    cursor = next;
    cursorMs = nextMs;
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

  const locate = bucketLocator(windows);
  for (const row of rows) {
    if (row.start == null || row.start === "") {
      continue;
    }
    const rawValue = row[statType as keyof StatisticsRow];
    if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
      continue;
    }
    const bucket = buckets[locate(timestamp(row.start))];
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
  const size = windows.length;
  const counts = new Uint32Array(size);
  const values = new Float64Array(size);
  const delta = requestedValue === "delta" || requestedValue === "change";
  const latest = delta || requestedValue === "last" || requestedValue === "state";
  const lastAt = latest ? new Float64Array(size).fill(-Infinity) : undefined;
  const firstAt = delta ? new Float64Array(size).fill(Infinity) : undefined;
  const firstValue = delta ? new Float64Array(size) : undefined;
  const locate = bucketLocator(windows);

  const isChange = delta;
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
    const raw = row.last_changed || row.last_updated;
    if (!raw) {
      continue;
    }
    const at = timestamp(raw);
    if (!Number.isFinite(at)) {
      continue;
    }
    const i = locate(at);
    if (i < 0) {
      if (isChange && rangeStart !== undefined && at < rangeStart &&
          (!beforeRange || at >= beforeRange.at)) {
        beforeRange = { at, value };
      }
      continue;
    }

    const count = counts[i]!;
    counts[i] = count + 1;
    if (lastAt) {
      // Stable chronological order: first arrival wins an earliest tie,
      // last arrival wins a latest tie (including a one-timestamp bucket).
      if (at >= lastAt[i]!) {
        lastAt[i] = at;
        values[i] = value;
      }
      if (firstAt && firstValue && at < firstAt[i]!) {
        firstAt[i] = at;
        firstValue[i] = value;
      }
    } else if (requestedValue === "min") {
      values[i] = count ? Math.min(values[i]!, value) : value;
    } else if (requestedValue === "max") {
      values[i] = count ? Math.max(values[i]!, value) : value;
    } else if (requestedValue === "sum" || requestedValue === "mean") {
      values[i] = values[i]! + value;
    }
  }

  let previousValue = beforeRange?.value;
  const buckets = emptyBuckets(windows, "history");
  buckets.forEach((bucket, i) => {
    const count = counts[i]!;
    if (!count) return;
    const rawValue = values[i]!;
    let aggregated: number | null;
    switch (requestedValue) {
      case "count":
        aggregated = count;
        break;
      case "change":
      case "delta":
        aggregated = finiteOrNull(rawValue - (previousValue ?? firstValue![i]!));
        previousValue = rawValue;
        break;
      case "last":
      case "state":
      case "min":
      case "max":
        aggregated = rawValue;
        break;
      case "sum":
        aggregated = finiteOrNull(rawValue);
        break;
      case "mean":
        aggregated = finiteOrNull(rawValue / count);
        break;
      default:
        aggregated = null;
    }
    bucket.value = aggregated;
    bucket.quality = aggregated === null ? "missing" : "ok";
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

function finiteOrNull(value: number): number | null {
  return Number.isFinite(value) ? value : null;
}

function timestamp(raw: string | number): number {
  // Date truncates fractional epoch milliseconds before bucket matching.
  return typeof raw === "number" ? Math.trunc(raw) : Date.parse(raw);
}

function bucketLocator(windows: BucketWindow[]): (at: number) => number {
  const starts = new Float64Array(windows.length);
  const ends = new Float64Array(windows.length);
  windows.forEach((window, i) => {
    starts[i] = window.start.getTime();
    ends[i] = window.end.getTime();
  });
  let cursor = 0;
  return (at) => {
    if (!Number.isFinite(at)) return -1;
    if (at >= starts[cursor]! && at < ends[cursor]!) return cursor;
    const next = cursor + 1;
    if (at >= starts[next]! && at < ends[next]!) {
      cursor = next;
      return next;
    }
    let low = 0;
    let high = starts.length - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (at < starts[mid]!) high = mid - 1;
      else if (at >= ends[mid]!) low = mid + 1;
      else {
        cursor = mid;
        return mid;
      }
    }
    return -1;
  };
}
