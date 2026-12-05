import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeConfig } from "../src/config";
import { fetchHeatmapBuckets } from "../src/data/provider";
import type { BucketValueName, HistoryStateRow, HomeAssistant } from "../src/types";

function historyHass(
  onCallApi: (method: string, path: string, parameters?: unknown) => void,
  rows: HistoryStateRow[][] = [[]],
): HomeAssistant {
  return {
    states: {},
    callWS: async () => {
      throw new Error("statistics unavailable");
    },
    callApi: async <T>(method: string, path: string, parameters?: unknown): Promise<T> => {
      onCallApi(method, path, parameters);
      if (parameters !== undefined) {
        // Mirrors hass.callApi + fetch(): parameters become a JSON body, and
        // GET requests with a body are rejected by the browser.
        throw new TypeError("Request with GET/HEAD method cannot have body.");
      }
      return rows as T;
    },
  };
}

function autoHass(
  statistics: () => Promise<unknown>,
  history: () => Promise<HistoryStateRow[][]> = async () => [[]],
): HomeAssistant {
  return {
    states: {},
    callWS: async <T>(): Promise<T> => (await statistics()) as T,
    callApi: async <T>(): Promise<T> => (await history()) as T,
  };
}

function autoConfig(hours = 2, rawHistoryHours = 24) {
  return normalizeConfig({
    entity: "sensor.example_power",
    range: { hours, align: "rolling" },
    bucket: { interval: "hour", value: "mean" },
    data: { provider: "auto", raw_history_hours: rawHistoryHours },
  });
}

afterEach(() => vi.useRealTimers());

describe("aligned statistics queries", () => {
  it.each([
    { interval: "month", range: { start: "2026-05-15", end: "2026-06-12" }, first: new Date(2026, 4, 1) },
    { interval: "hour", range: { hours: 2, align: "rolling" }, first: new Date(2026, 4, 15, 13) },
  ] as const)("includes the first $interval statistic", async ({ interval, range, first }) => {
    vi.useFakeTimers();
    const now = new Date(2026, 4, 15, 15, 30);
    vi.setSystemTime(now);
    const entity = "sensor.example";
    const config = normalizeConfig({ entity, range, bucket: { interval, value: "mean" }, data: { provider: "statistics" } });
    const row = { start: first.toISOString(), mean: 7 };
    const callWS = vi.fn(async (message: Record<string, unknown>) => ({
      [entity]: row.start >= String(message.start_time) ? [row] : [],
    }));
    const hass: HomeAssistant = { states: {}, callWS: async <T>(message: Record<string, unknown>) => await callWS(message) as T };
    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(callWS).toHaveBeenCalledWith(expect.objectContaining({
      start_time: first.toISOString(),
      end_time: (interval === "month" ? new Date(2026, 5, 12) : now).toISOString(),
    }));
    expect(result.buckets[0]).toMatchObject({ start: first, value: 7 });
  });
});

describe("fetchHeatmapBuckets history fallback", () => {
  it("encodes the history query into the path instead of a GET body", async () => {
    const calls: Array<{ method: string; path: string; parameters?: unknown }> = [];
    const hass = historyHass((method, path, parameters) => {
      calls.push({ method, path, parameters });
    });
    const config = normalizeConfig({
      entity: "sensor.example_power",
      range: { hours: 6, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
      data: { provider: "history" },
    });
    const entity = config.entities[0]!;

    const result = await fetchHeatmapBuckets(hass, config, entity);

    expect(calls).toHaveLength(1);
    const call = calls[0]!;
    expect(call.method).toBe("GET");
    expect(call.parameters).toBeUndefined();
    expect(call.path).toMatch(/^history\/period\/[^?]+\?/);
    const query = new URLSearchParams(call.path.split("?")[1] ?? "");
    expect(query.get("filter_entity_id")).toBe("sensor.example_power");
    expect(query.get("end_time")).toMatch(/Z$/);
    expect(query.has("minimal_response")).toBe(true);
    expect(query.has("no_attributes")).toBe(true);
    expect(result.warning).toBeUndefined();
  });

  it("returns aggregated buckets from the history response", async () => {
    vi.useFakeTimers();
    const now = new Date("2026-01-15T15:21:00.000Z");
    vi.setSystemTime(now);
    const bucketStart = new Date(now);
    bucketStart.setHours(bucketStart.getHours() - 1, 0, 0, 0);
    const sampleAt = (minute: number) =>
      new Date(bucketStart.getTime() + minute * 60 * 1000).toISOString();
    const rows: HistoryStateRow[][] = [
      [
        { state: "2", last_changed: sampleAt(10) },
        { state: "4", last_changed: sampleAt(20) },
      ],
    ];
    const hass = historyHass(() => undefined, rows);
    const config = normalizeConfig({
      entity: "sensor.example_power",
      range: { hours: 2, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
      data: { provider: "history" },
    });
    const entity = config.entities[0]!;

    const result = await fetchHeatmapBuckets(hass, config, entity);

    expect(result.source).toBe("history");
    expect(result.buckets.some((bucket) => bucket.value === 3)).toBe(true);
  });
});

describe("fetchHeatmapBuckets automatic provider diagnostics", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 1, 12, 30));
  });

  it("warns when a statistics failure falls back to successful raw history", async () => {
    const hass = autoHass(async () => {
      throw new Error("statistics unavailable; token=do-not-expose");
    });
    const config = autoConfig();

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("history");
    expect(result.warning).toBe("Statistics query failed. Showing raw history instead.");
    expect(result.warning).not.toContain("do-not-expose");
  });

  it("warns when the statistics response has no requested entity", async () => {
    const hass = autoHass(async () => ({}));
    const config = autoConfig();

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("history");
    expect(result.warning).toBe(
      "No mean statistics were available for sensor.example_power. Showing raw history instead.",
    );
  });

  it("checks statistics availability before filling missing values with zero", async () => {
    const hass = autoHass(
      async () => ({}),
      async () => [[{ state: "7", last_changed: new Date().toISOString() }]],
    );
    const config = normalizeConfig({
      entity: "sensor.example_power",
      range: { hours: 2, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
      data: { provider: "auto", raw_history_hours: 24 },
      missing: { mode: "zero" },
    });

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("history");
    expect(result.buckets.some((bucket) => bucket.value === 7)).toBe(true);
    expect(result.warning).toBe(
      "No mean statistics were available for sensor.example_power. Showing raw history instead.",
    );
  });

  it("checks the requested statistic type before filling missing values with zero", async () => {
    const hass = autoHass(
      async () => ({
        "sensor.example_power": [{ start: new Date().toISOString(), sum: 12 }],
      }),
      async () => [[{ state: "7", last_changed: new Date().toISOString() }]],
    );
    const config = normalizeConfig({
      entity: "sensor.example_power",
      range: { hours: 2, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
      data: { provider: "auto", raw_history_hours: 24 },
      missing: { mode: "zero" },
    });

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("history");
    expect(result.buckets.some((bucket) => bucket.value === 7)).toBe(true);
    expect(result.warning).toBe(
      "No mean statistics were available for sensor.example_power. Showing raw history instead.",
    );
  });

  it("preserves missing-value fill for the explicit statistics provider", async () => {
    const hass = autoHass(async () => ({}));
    const config = normalizeConfig({
      entity: "sensor.example_power",
      range: { hours: 2, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
      data: { provider: "statistics" },
      missing: { mode: "zero" },
    });

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("statistics");
    expect(result.warning).toBeUndefined();
    expect(result.buckets.length).toBeGreaterThan(0);
    expect(result.buckets.every((bucket) => bucket.value === 0)).toBe(true);
  });

  it("warns when statistics rows do not contain the requested type", async () => {
    const hass = autoHass(async () => ({
      "sensor.example_power": [{ start: new Date().toISOString(), sum: 12 }],
    }));
    const config = autoConfig();

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.source).toBe("history");
    expect(result.warning).toBe(
      "No mean statistics were available for sensor.example_power. Showing raw history instead.",
    );
  });

  it("reports the statistics failure before the raw-history cap", async () => {
    let historyCalls = 0;
    const hass = autoHass(
      async () => {
        throw new Error("statistics unavailable");
      },
      async () => {
        historyCalls += 1;
        return [[]];
      },
    );
    const config = autoConfig(48, 24);

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(historyCalls).toBe(0);
    expect(result.warning).toBe(
      "Statistics query failed. This window spans 48 elapsed hours, over data.raw_history_hours (24). Use recorder statistics, reduce the range, or explicitly raise the cap.",
    );
  });

  it("reports missing statistics before a raw-history request failure", async () => {
    const hass = autoHass(
      async () => ({}),
      async () => {
        throw new Error("history request failed; token=do-not-expose");
      },
    );
    const config = autoConfig();

    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);

    expect(result.warning).toBe(
      "No mean statistics were available for sensor.example_power. History fallback failed.",
    );
    expect(result.warning).not.toContain("do-not-expose");
  });
});

describe("provider response shapes", () => {
  it.each(["sensor.example_power", "toString", "constructor", "__proto__"])("reads only own statistics arrays for %s", async (entity) => {
    const config = autoConfig();
    config.data.provider = "statistics";
    const rows = [{ start: new Date(Date.now() - 30 * 60_000).toISOString(), mean: 9 }];
    const read = (response: unknown) => fetchHeatmapBuckets(
      autoHass(async () => response), config, { name: entity, entity },
    );
    const inherited = await read(Object.create({ [entity]: rows }));
    expect(inherited.warning).toBeUndefined();
    expect(inherited.buckets.every((bucket) => bucket.value === null)).toBe(true);
    const own = await read({ [entity]: rows });
    expect(own.buckets.some((bucket) => bucket.value === 9)).toBe(true);
  });

  it("reports malformed statistics and history response shapes", async () => {
    const config = autoConfig();
    const entity = config.entities[0]!;
    config.data.provider = "statistics";
    for (const response of [null, "statistics", [], { [entity.entity]: {} }]) {
      const result = await fetchHeatmapBuckets(autoHass(async () => response), config, entity);
      expect(result.warning).toBe("Invalid statistics response.");
      expect(result.buckets.every((bucket) => bucket.value === null)).toBe(true);
    }
    config.data.provider = "history";
    for (const response of [null, "history", {}, [{}]]) {
      const hass = historyHass(() => {}, response as HistoryStateRow[][]);
      const result = await fetchHeatmapBuckets(hass, config, entity);
      expect(result.warning).toBe("Invalid history response.");
      expect(result.buckets.every((bucket) => bucket.value === null)).toBe(true);
    }
  });
});

describe("provider admission", () => {
  it.each([
    ["00:00", "03:00", 1, 0],
    ["00:30", "01:30", 1, 0],
    ["00:30", "01:30", 1.5, 0],
    ["00:30", "01:30", 2, 2],
  ] as const)("bounds hourly windows from %s to %s at %s cells", async (start, end, cap, expected) => {
    const callWS = vi.fn().mockResolvedValue({});
    const callApi = vi.fn();
    const config = normalizeConfig({
      entity: "sensor.example",
      range: { start: `2026-01-01T${start}:00`, end: `2026-01-01T${end}:00` },
      bucket: { interval: "hour" }, data: { provider: "statistics", max_cells: cap },
    });
    const result = await fetchHeatmapBuckets({ states: {}, callWS, callApi }, config, config.entities[0]!);
    expect(result.buckets).toHaveLength(expected);
    expect(callApi).not.toHaveBeenCalled();
    if (expected === 0) {
      expect(result.source).toBe("current");
      expect(result.warning).toContain("data.max_cells");
      expect(callWS).not.toHaveBeenCalled();
    } else {
      expect(result.warning).toBeUndefined();
      expect(result.buckets.every((bucket) => bucket.quality === "missing")).toBe(true);
      expect(callWS).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    ["statistics", "mean", "Statistics query failed."],
    ["history", "mean", "History fallback failed."],
    ["auto", "count", "History fallback failed."],
    ["auto", "mean", "Statistics query failed. History fallback failed."],
  ] as const)("uses the standard warning for %s with %s", async (provider, value, warning) => {
    const failure = async () => { throw new Error("upstream diagnostic"); };
    const config = normalizeConfig({
      entity: "sensor.example", range: { hours: 2, align: "rolling" },
      bucket: { interval: "hour", value }, data: { provider },
    });
    const result = await fetchHeatmapBuckets(autoHass(failure, failure), config, config.entities[0]!);
    expect(result.warning).toBe(warning);
  });
});

it("checks estimated cell capacity before stepping through windows", async () => {
  const config = normalizeConfig({
    entity: "sensor.example", range: { start: "2026-01-01", end: "2026-01-08" },
    bucket: { interval: "week" }, data: { max_cells: 0.5 },
  });
  const step = vi.spyOn(Date.prototype, "getDay");
  try {
    const result = await fetchHeatmapBuckets({ states: {}, callWS: vi.fn() }, config, config.entities[0]!);
    expect(step).not.toHaveBeenCalled();
    expect(result.buckets).toEqual([]);
  } finally {
    step.mockRestore();
  }
});

describe("numeric provider selection", () => {
  it.each(["auto", "history"] as const)("warns before requesting unsupported metrics with %s", async provider => {
    const statistics = vi.fn(async () => ({}));
    const history = vi.fn(async () => [[]]);
    const hass = autoHass(statistics, history);
    for (const value of ["percent_on", "duration_on", "unrecognized"]) {
      const config = normalizeConfig({
        entity: "sensor.example_power", range: { hours: 1 },
        data: { provider }, bucket: { value: value === "unrecognized" ? "mean" : value as BucketValueName },
      });
      if (value === "unrecognized") {
        config.bucket.value = value as BucketValueName;
      }
      const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);
      expect(result.source).toBe("current");
      expect(result.warning).toBe("No supported data provider is available for this bucket value yet.");
      expect(result.buckets.every(bucket => bucket.quality === "missing")).toBe(true);
    }
    expect(statistics).not.toHaveBeenCalled();
    expect(history).not.toHaveBeenCalled();
  });

  it("falls back to history when recorder values are non-finite", async () => {
    const at = new Date(Date.now() - 3_600_000).toISOString();
    const hass = autoHass(
      async () => ({ "sensor.example_power": [{ start: at, mean: NaN }] }),
      async () => [[{ state: "8", last_changed: at }]],
    );
    const config = autoConfig();
    const result = await fetchHeatmapBuckets(hass, config, config.entities[0]!);
    expect(result.source).toBe("history");
    expect(result.buckets.some(bucket => bucket.value === 8)).toBe(true);
  });
});
