import { restoreTimeZone } from "./helpers/tz";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  addInterval,
  alignStart,
  generateBucketWindows,
  historyRowsToBuckets,
  statisticsRowsToBuckets,
} from "../src/data/buckets";

describe("bucket generation", () => {
  it("keeps early Gregorian years when a week crosses the new year", () => {
    const start = alignStart(new Date("0099-01-01T12:00:00"), "week");
    expect(start).toEqual(new Date("0098-12-29T00:00:00"));
    expect(addInterval(start, "week")).toEqual(new Date("0099-01-05T00:00:00"));
  });

  it("generates day buckets across a range", () => {
    const start = new Date(2026, 4, 1, 12);
    const end = new Date(2026, 4, 4);
    const windows = generateBucketWindows({ start, end }, "day");

    expect(windows.map((window) => window.start)).toEqual([
      new Date(2026, 4, 1), new Date(2026, 4, 2), new Date(2026, 4, 3),
    ]);
    expect(windows[2]?.end).toEqual(end);
  });
});

describe("statisticsRowsToBuckets", () => {
  it("maps statistic rows into bucket values", () => {
    const windows = generateBucketWindows(
      {
        start: new Date(2026, 4, 1),
        end: new Date(2026, 4, 3),
      },
      "day",
    );
    const buckets = statisticsRowsToBuckets(
      windows,
      [
        { start: windows[0]?.start.toISOString(), mean: 10 },
        { start: windows[1]?.start.toISOString(), mean: 12 },
      ],
      "mean",
      "empty",
    );

    expect(buckets.slice(0, 2).map((bucket) => bucket.value)).toEqual([10, 12]);
  });
});

describe("historyRowsToBuckets", () => {
  it.each([["min", -7], ["max", 81]] as const)("finds the %s of 150,000 samples in one bucket", (operation, expected) => {
    const start = new Date(2026, 0, 1);
    const at = start.toISOString();
    const rows = Array(150_000).fill({ state: "2", last_changed: at });
    rows[149_998] = { state: "-7", last_changed: at };
    rows[149_999] = { state: "81", last_changed: at };
    const buckets = historyRowsToBuckets([{ start, end: new Date(2026, 0, 2) }], rows, operation, "empty");
    expect(buckets[0]?.value).toBe(expected);
  });

  it("keeps boundaries, input-order sums and stable timestamp ties for unordered history", () => {
    const windows = [100, 300].map((start) => ({ start: new Date(start), end: new Date(start + 100) }));
    const samples = [[199, 10], [300, 5], [100, 4], [100, 6], [200, 999], [199, 8], [400, 999]] as const;
    const rows = samples.map(([time, value], i) => ({
      last_updated: i % 2 ? new Date(time).toISOString() : time,
      state: String(value),
    }));
    const expected = {
      mean: [7, 5], min: [4, 5], max: [10, 5], last: [8, 5], state: [8, 5],
      sum: [28, 5], delta: [4, -3], change: [4, -3], count: [4, 1],
      percent_on: [null, null], duration_on: [null, null],
    };
    for (const metric of Object.keys(expected) as Array<keyof typeof expected>) {
      expect(historyRowsToBuckets(windows, rows, metric, "empty").map((bucket) => bucket.value)).toEqual(expected[metric]);
    }
  });

  it("preserves arrival-order floating-point sums across unordered timestamps", () => {
    const windows = [{ start: new Date(100), end: new Date(200) }];
    const rows = [
      { state: "1e20", last_updated: 130 },
      { state: "-1e20", last_updated: 100 },
      { state: "1", last_updated: 111 },
    ];
    expect(historyRowsToBuckets(windows, rows, "sum", "empty")[0]?.value).toBe(1);
    expect(historyRowsToBuckets(windows, rows, "mean", "empty")[0]?.value).toBe(1 / 3);
  });

  it("aggregates raw numeric history", () => {
    const windows = generateBucketWindows(
      {
        start: new Date(2026, 4, 1),
        end: new Date(2026, 4, 1, 2),
      },
      "hour",
    );
    const buckets = historyRowsToBuckets(
      windows,
      [
        { state: "1", last_changed: new Date(2026, 4, 1, 0, 5).toISOString() },
        { state: "3", last_changed: new Date(2026, 4, 1, 0, 55).toISOString() },
        { state: "6", last_changed: new Date(2026, 4, 1, 1, 30).toISOString() },
      ],
      "mean",
      "empty",
    );

    expect(buckets.map((bucket) => bucket.value)).toEqual([2, 6]);
  });
});

describe("DST hour buckets (America/New_York)", () => {
  const originalTz = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "America/New_York";
  });

  afterAll(() => restoreTimeZone(originalTz));
it("keeps every 5-minute bucket across the fall-back transition", () => {
  const windows = generateBucketWindows(
    {
      start: new Date("2026-11-01T04:00:00Z"),
      end: new Date("2026-11-02T05:00:00Z"),
    },
    "5minute",
  );

  expect(windows).toHaveLength(300);

  for (const window of windows) {
    expect(
      window.end.getTime() - window.start.getTime(),
    ).toBe(300_000);
  }

  const repeatedOneAm = windows.filter(
    (window) => window.start.getHours() === 1,
  );

  expect(repeatedOneAm).toHaveLength(24);

  expect(
    repeatedOneAm
      .slice(0, 12)
      .every((window) => window.start.getTimezoneOffset() === 240),
  ).toBe(true);

  expect(
    repeatedOneAm
      .slice(12)
      .every((window) => window.start.getTimezoneOffset() === 300),
  ).toBe(true);
});
  it.each([
    ["5minute", "2026-11-01T06:30:00.000Z"],
    ["hour", "2026-11-01T06:00:00.000Z"],
  ] as const)("floors %s in the second occurrence of the fall-back hour", (interval, expected) => {
    for (const instant of ["2026-11-01T06:30:00Z", "2026-11-01T06:34:59.999Z"]) {
      expect(alignStart(new Date(instant), interval).toISOString()).toBe(expected);
    }
  });

  it("keeps 23 elapsed hours across the spring-forward day", () => {
    const windows = generateBucketWindows(
      { start: new Date("2026-03-08T05:00:00Z"), end: new Date("2026-03-09T04:00:00Z") },
      "hour",
    );

    expect(windows).toHaveLength(23);
    for (const window of windows) {
      expect(window.end.getTime() - window.start.getTime()).toBe(3_600_000);
    }
    expect(windows.map((window) => window.start.getHours())).toEqual([
      0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
    ]);
  });

  it("keeps 25 elapsed hours across the fall-back day", () => {
    const windows = generateBucketWindows(
      { start: new Date("2026-11-01T04:00:00Z"), end: new Date("2026-11-02T05:00:00Z") },
      "hour",
    );

    expect(windows).toHaveLength(25);
    for (const window of windows) {
      expect(window.end.getTime() - window.start.getTime()).toBe(3_600_000);
    }
    const repeatedOneAm = windows.filter((window) => window.start.getHours() === 1);
    expect(repeatedOneAm).toHaveLength(2);
    expect(repeatedOneAm[0]?.start.getTimezoneOffset()).toBe(240);
    expect(repeatedOneAm[1]?.start.getTimezoneOffset()).toBe(300);
  });

  it("does not drop a statistics row when the fall-back hour repeats", () => {
    const windows = generateBucketWindows(
      { start: new Date("2026-11-01T04:00:00Z"), end: new Date("2026-11-02T05:00:00Z") },
      "hour",
    );
    const rows = windows.map((window, index) => ({
      start: window.start.toISOString(),
      mean: index,
    }));

    const buckets = statisticsRowsToBuckets(windows, rows, "mean", "empty");

    expect(buckets).toHaveLength(25);
    expect(buckets.map((bucket) => bucket.value)).toEqual(rows.map((row) => row.mean));
  });

  it("keeps local midnight aligned to a new day after spring forward", () => {
    const windows = generateBucketWindows(
      { start: new Date("2026-03-07T05:00:00Z"), end: new Date("2026-03-10T04:00:00Z") },
      "hour",
    );

    expect(windows).toHaveLength(71);
    expect(windows[47]?.start.getHours()).toBe(0);
    expect(windows[47]?.start.getDate()).toBe(9);
  });
});

describe("bounded bucket generation", () => {
  function oneStepRange() {
    let reads = 0;
    return {
      start: new Date(2026, 0, 1),
      get end() {
        if (++reads > 2) throw new Error("Step budget reached.");
        return new Date(2026, 0, 2);
      },
    };
  }

  it("requires a supported interval at the first step", () => {
    expect(() => generateBucketWindows(oneStepRange(), "hours" as never)).toThrow(/bucket\.interval/);
  });

  it("requires each calendar step to advance", () => {
    const step = vi.spyOn(Date.prototype, "getDate").mockReturnValue(0);
    try {
      expect(() => generateBucketWindows(oneStepRange(), "day")).toThrow(/advance/);
    } finally {
      step.mockRestore();
    }
  });
});

it("stops generation at the first window beyond the configured limit", () => {
  let checks = 0;
  const end = new Date(2026, 0, 8);
  const range = {
    start: new Date(2026, 0, 1),
    get end() {
      checks += 1;
      return end;
    },
  };
  expect(generateBucketWindows(range, "hour", 2)).toBeNull();
  expect(checks).toBe(3);
});

describe("midnight DST boundaries (America/Havana)", () => {
  const originalTz = process.env.TZ;
  beforeAll(() => { process.env.TZ = "America/Havana"; });
  afterAll(() => restoreTimeZone(originalTz));

  it("returns to midnight on the day following the gap", () => {
    const windows = generateBucketWindows({ start: new Date(2026, 2, 7), end: new Date(2026, 2, 11) }, "day");
    expect(windows.map(({ start }) => [start.getDate(), start.getHours()])).toEqual([
      [7, 0], [8, 1], [9, 0], [10, 0],
    ]);
    expect(windows.at(-1)?.end).toEqual(new Date(2026, 2, 11));
  });

  it.each([
    ["week", 2], ["month", 1],
  ] as const)("selects the %s boundary before resolving local midnight", (interval, firstDay) => {
    expect(alignStart(new Date(2026, 2, 8, 12), interval)).toEqual(new Date(2026, 2, firstDay));
  });

  it("returns to midnight after a month starts in a gap", () => {
    // April 1, 2012 began at 01:00 in Havana.
    const start = alignStart(new Date(2012, 3, 15), "month");
    expect(start.getHours()).toBe(1);
    expect(addInterval(start, "month")).toEqual(new Date(2012, 4, 1));
  });
});

it("returns to midnight after a week starts in a gap", () => {
  const originalTz = process.env.TZ;
  process.env.TZ = "Africa/Casablanca";
  try {
    const start = alignStart(new Date(2009, 5, 1, 12), "week");
    expect(start.getHours()).toBe(1);
    expect(addInterval(start, "week")).toEqual(new Date(2009, 5, 8));
  } finally {
    restoreTimeZone(originalTz);
  }
});

it("keeps hourly alignment on whole hours across sub-hour DST transitions", () => {
  const originalTz = process.env.TZ;
  process.env.TZ = "Australia/Lord_Howe";
  try {
    // Spring-forward: 2026-10-04 jumps 02:00 +10:30 -> 02:30 +11:00.
    // Starting at 02:45 +11:00 clamps only the first window to 02:30 +11:00 while
    // keeping subsequent windows on exact local whole hours (03:00, 04:00).
    const springInput = new Date("2026-10-03T15:45:00Z");
    const springAligned = alignStart(springInput, "hour");
    expect(springAligned.getTime()).toBeLessThanOrEqual(springInput.getTime());
    expect(springInput.getTime()).toBeLessThan(springAligned.getTime() + 3_600_000);
    const springWindows = generateBucketWindows(
      { start: springInput, end: new Date("2026-10-03T18:00:00Z") },
      "hour",
    );
    expect(springWindows.map(({ start }) => [start.getHours(), start.getMinutes()])).toEqual([
      [2, 30],
      [3, 0],
      [4, 0],
    ]);
    expect(springWindows[0]?.start.toISOString()).toBe("2026-10-03T15:30:00.000Z");
    expect(springWindows[0]?.end.toISOString()).toBe("2026-10-03T16:00:00.000Z");

    // Fall-back: 2026-04-05 repeats 01:30..02:00 (+11:00 -> +10:30).
    // Starting at second 01:45 +10:30 keeps alignStart containing the input and
    // places subsequent windows on exact local whole hours (02:00, 03:00 +10:30).
    const fallInput = new Date("2026-04-04T15:15:00Z");
    const fallAligned = alignStart(fallInput, "hour");
    expect(fallAligned.getTime()).toBeLessThanOrEqual(fallInput.getTime());
    expect(fallInput.getTime()).toBeLessThan(fallAligned.getTime() + 3_600_000);
    const fallWindows = generateBucketWindows(
      { start: fallInput, end: new Date("2026-04-04T17:30:00Z") },
      "hour",
    );
    expect(fallWindows.slice(1).map(({ start }) => [start.getHours(), start.getMinutes()])).toEqual([
      [2, 0],
      [3, 0],
    ]);
  } finally {
    restoreTimeZone(originalTz);
  }
});

describe("numeric observations", () => {
  const hour = 3_600_000;
  const windows = Array.from({ length: 4 }, (_, i) => ({
    start: new Date(i * hour), end: new Date((i + 1) * hour),
  }));
  const sample = (hours: number, state: string) => ({
    last_changed: new Date(hours * hour).toISOString(), state,
  });

  it("preserves epoch zero and finite observations across missing duplicate rows", () => {
    const rows = [
      { start: 0, mean: 0 }, { start: 0, mean: null }, { start: 0, mean: Infinity },
      { start: hour, mean: NaN }, { start: 2 * hour, mean: -Infinity },
    ];
    const buckets = statisticsRowsToBuckets(windows, rows, "mean", "empty");
    expect(buckets.map(({ value, quality }) => [value, quality])).toEqual([
      [0, "ok"], [null, "missing"], [null, "missing"], [null, "missing"],
    ]);
    const carried = statisticsRowsToBuckets(windows, rows, "mean", "carry_forward");
    expect(carried.map(({ value, quality }) => [value, quality])).toEqual([
      [0, "ok"], [0, "carried"], [0, "carried"], [0, "carried"],
    ]);
  });

  it("skips blank states and uses the update timestamp when the change timestamp is empty", () => {
    const rows = [sample(0, ""), sample(0, "   "), sample(1, " 0 "), {
      state: " 8 ", last_changed: "", last_updated: new Date(2 * hour).toISOString(),
    }];
    expect(historyRowsToBuckets(windows, rows, "mean", "empty").map(b => b.value))
      .toEqual([null, 0, 8, null]);
  });

  it.each(["delta", "change"] as const)("attributes each %s transition to its destination bucket", metric => {
    const rows = [sample(3.5, "7"), sample(0.5, "6"), sample(3, "9"), sample(0, "2"), sample(1, "10")];
    const values = (data: typeof rows) => historyRowsToBuckets(windows, data, metric, "empty").map(b => b.value);
    expect(values(rows)).toEqual([4, 4, null, -3]);
    expect(values([...rows, sample(-1, "5"), sample(-2, "20")])).toEqual([1, 4, null, -3]);
  });

  it.each(["sum", "mean", "delta", "change"] as const)("treats overflow in %s as missing", metric => {
    const value = Number.MAX_VALUE;
    const first = metric === "sum" || metric === "mean" ? value : -value;
    const rows = [sample(0, String(first)), sample(0.5, String(value))];
    expect(historyRowsToBuckets(windows, rows, metric, "empty")[0])
      .toMatchObject({ value: null, quality: "missing" });
  });

  it.each(["percent_on", "duration_on"] as const)("leaves %s samples unaggregated", metric => {
    expect(historyRowsToBuckets(windows, [sample(0, "3")], metric, "empty")[0])
      .toMatchObject({ value: null, quality: "missing" });
  });
});
