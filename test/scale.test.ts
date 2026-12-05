import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import { buildScale, colorForValue, formatValue, legendGradient } from "../src/scale";
import type { BucketValue } from "../src/types";

const buckets: BucketValue[] = [
  {
    start: new Date("2026-05-01T00:00:00Z"),
    end: new Date("2026-05-02T00:00:00Z"),
    value: 0,
    quality: "ok",
    source: "statistics",
  },
  {
    start: new Date("2026-05-02T00:00:00Z"),
    end: new Date("2026-05-03T00:00:00Z"),
    value: 100,
    quality: "ok",
    source: "statistics",
  },
];

const signedBuckets: BucketValue[] = [-8, -3, 0, 2, 5].map((value, index) => ({
  start: new Date(`2026-05-01T0${index}:00:00Z`),
  end: new Date(`2026-05-01T0${index + 1}:00:00Z`),
  value,
  quality: "ok" as const,
  source: "statistics" as const,
}));

function bucketsFor(values: number[]): BucketValue[] {
  return values.map((value, index) => ({
    start: new Date(2026, 4, 1 + index),
    end: new Date(2026, 4, 2 + index),
    value,
    quality: "ok" as const,
    source: "statistics" as const,
  }));
}

describe("scale", () => {
  it("mirrors asymmetric stops in the selected domain", () => {
    const colors = ["#000000", "#112233", "#334455", "#ffffff"];
    for (const positions of [[0, 0.5, 0.75, 1], [10, 30, 40, 50]]) {
      const stops = positions.map((value, index) => ({ value, color: colors[index]! }));
      const scale = buildScale(buckets, { min: 10, max: 50, stops, invert: true });
      expect(scale.stops).toEqual([10, 20, 30, 50].map((value, index) => ({
        value, color: colors[3 - index],
      })));
      expect(stops.map((stop) => stop.value)).toEqual(positions);
    }
  });

  it("displays localized zero when a negative value rounds to zero", () => {
    const scale = buildScale(buckets, { unit: "V" });
    for (const locale of ["en-US", "ar-EG"]) {
      for (const value of [-0, -0.0049]) {
        expect(formatValue(value, scale, locale)).toBe(formatValue(0, scale, locale));
      }
    }
    expect(formatValue(-0.005, scale, "en-US")).toBe("-0.01 V");
  });

  it("builds a fixed scale", () => {
    const scale = buildScale(buckets, { min: 0, max: 100, unit: "%" });

    expect(scale.min).toBe(0);
    expect(scale.max).toBe(100);
    expect(formatValue(42.123, scale, "en-US")).toBe("42.1 %");
  });

  it.each([
    ["en_US", "en-US"],
    ["de_DE", "de-DE"],
    ["", undefined],
    ["bad language", undefined],
  ])("formats numeric values with locale %j", (language, expected) => {
    const scale = buildScale(buckets, {});
    expect(formatValue(42.25, scale, language)).toBe(formatValue(42.25, scale, expected));
  });

  it("honors stop color edits after normalization and falls back on non-canonical colors", () => {
    const scale = buildScale(buckets, {
      min: 0, max: 100, stops: [{ value: 0, color: "#000" }, { value: 1, color: "#fff" }],
    });
    expect(colorForValue(50, scale)).toBe("rgb(128, 128, 128)");
    scale.stops[1]!.color = "#f00";
    expect(colorForValue(50, scale)).toBe("rgb(128, 0, 0)");
    scale.stops[1]!.color = "red";
    expect(colorForValue(50, scale)).toBe("#999999");
  });

  it("interpolates colors", () => {
    const scale = buildScale(buckets, {
      min: 0,
      max: 100,
      stops: [
        { value: 0, color: "#000000" },
        { value: 100, color: "#ffffff" },
      ],
    });

    expect(colorForValue(50, scale)).toBe("rgb(128, 128, 128)");
  });

  it("treats 0..1 stops as relative to the active scale", () => {
    const scale = buildScale(buckets, {
      min: 0,
      max: 1000,
      stops: [
        { value: 0, color: "#000000" },
        { value: 0.5, color: "#ffffff" },
        { value: 1, color: "#ff0000" },
      ],
    });

    expect(scale.stops.map((stop) => stop.value)).toEqual([0, 500, 1000]);
    expect(colorForValue(500, scale)).toBe("rgb(255, 255, 255)");
  });

  it("auto-scales to the observed non-zero bucket range", () => {
    const scale = buildScale(
      [
        {
          start: new Date("2026-05-01T00:00:00Z"),
          end: new Date("2026-05-01T01:00:00Z"),
          value: 0,
          quality: "ok",
          source: "statistics",
        },
        {
          start: new Date("2026-05-01T01:00:00Z"),
          end: new Date("2026-05-01T02:00:00Z"),
          value: 3756,
          quality: "ok",
          source: "statistics",
        },
        {
          start: new Date("2026-05-01T02:00:00Z"),
          end: new Date("2026-05-01T03:00:00Z"),
          value: 4137,
          quality: "ok",
          source: "statistics",
        },
      ],
      {
        ignore_zero: "auto",
        stops: [
          { value: 0, color: "#000000" },
          { value: 1, color: "#ffffff" },
        ],
      },
    );

    expect(scale.min).toBe(3756);
    expect(scale.max).toBe(4137);
  });

  it("can trim outlier-driven scale endpoints", () => {
    const scale = buildScale(
      [10, 11, 12, 13, 14, 1000].map((value, index) => ({
        start: new Date(`2026-05-01T0${index}:00:00Z`),
        end: new Date(`2026-05-01T0${index + 1}:00:00Z`),
        value,
        quality: "ok" as const,
        source: "statistics" as const,
      })),
      {
        outlier_clip: 20,
      },
    );

    expect(scale.min).toBe(11);
    expect(scale.max).toBe(14);
    expect(scale.clippedLow).toBe(true);
    expect(scale.clippedHigh).toBe(true);
  });

  it("applies sensitivity as a color contrast curve", () => {
    const normal = buildScale(buckets, {
      min: 0,
      max: 100,
      stops: [
        { value: 0, color: "#000000" },
        { value: 100, color: "#ffffff" },
      ],
    });
    const softened = buildScale(buckets, {
      min: 0,
      max: 100,
      sensitivity: 0.5,
      stops: [
        { value: 0, color: "#000000" },
        { value: 100, color: "#ffffff" },
      ],
    });

    expect(colorForValue(75, normal)).toBe("rgb(191, 191, 191)");
    expect(colorForValue(75, softened)).toBe("rgb(159, 159, 159)");
    expect(legendGradient(softened)).toContain("rgb(");
  });

  it("keeps negative values when zero is ignored explicitly", () => {
    const scale = buildScale(signedBuckets, {
      ignore_zero: true,
      stops: [
        { value: 0, color: "#000000" },
        { value: 1, color: "#ffffff" },
      ],
    });

    expect(scale.min).toBe(-8);
    expect(scale.max).toBe(5);
    expect(colorForValue(-8, scale)).not.toBe(colorForValue(2, scale));
  });

  it("does not auto-ignore zero for signed series", () => {
    for (const config of [{}, { ignore_zero: "auto" as const }]) {
      const scale = buildScale(signedBuckets, config);

      expect(scale.min).toBe(-8);
      expect(scale.max).toBe(5);
      expect(scale.clippedLow).toBe(false);
    }
  });

  it("keeps the scale ascending when a fixed min sits above every observed value", () => {
    const scale = buildScale(bucketsFor([10, 12, 15, 20]), { min: 50 });

    expect(scale.min).toBe(50);
    expect(scale.max).toBeGreaterThan(scale.min);
    expect(scale.stops.map((stop) => stop.value)).toEqual(
      [...scale.stops.map((stop) => stop.value)].sort((a, b) => a - b),
    );
    expect(scale.stops[0]?.color).toBe("#3a6ea5");
    expect(scale.clippedLow).toBe(true);
  });

  it("uses a magnitude-aware widening step when fixed min is far above data", () => {
    const scale = buildScale(bucketsFor([1, 2, 3]), { min: 1e20 });

    expect(scale.min).toBe(1e20);
    expect(scale.max).toBeGreaterThan(scale.min);
    expect(scale.max - scale.min).toBeLessThan(1e6);
  });

  it("keeps the scale ascending when fixed max sits below every observed value", () => {
    const scale = buildScale(bucketsFor([300, 1200, 3000]), { max: -1e20 });

    expect(scale.max).toBe(-1e20);
    expect(scale.min).toBeLessThan(scale.max);
    expect(scale.max - scale.min).toBeLessThan(1e6);
    expect(scale.stops[0]?.color).toBe("#3a6ea5");
    expect(scale.clippedHigh).toBe(true);
  });

  it("keeps widened bounds and stops finite at both Number extrema", () => {
    const fixedMin = buildScale(bucketsFor([1, 2, 3]), { min: Number.MAX_VALUE });
    const fixedMax = buildScale(bucketsFor([-3, -2, -1]), { max: -Number.MAX_VALUE });

    for (const scale of [fixedMin, fixedMax]) {
      expect(scale.min).toBeLessThan(scale.max);
      expect([scale.min, scale.max, ...scale.stops.map((stop) => stop.value)]).toSatisfy(
        (values: number[]) => values.every(Number.isFinite),
      );
      expect(formatValue(scale.min, scale, "en-US")).not.toBe("missing");
      expect(formatValue(scale.max, scale, "en-US")).not.toBe("missing");
      const legendColors = new Set(legendGradient(scale).match(/rgb\([^)]*\)/g) ?? []);
      expect(legendColors.size).toBeGreaterThan(2);
    }
  });

  it("keeps near-zero fixed bounds from collapsing on one-step widening", () => {
    const scale = buildScale(bucketsFor([1e-30, 2e-30, 3e-30]), { min: 1e-30 });

    expect(scale.min).toBe(1e-30);
    expect(scale.max).toBeGreaterThan(scale.min);
    expect(scale.max - scale.min).toBeLessThan(1e-20);
  });

  it("keeps a usable gradient when a fixed zero max sits below positive data", () => {
    const scale = buildScale(bucketsFor([1, 2, 3]), { max: 0 });

    expect(scale.min).toBe(-1);
    expect(scale.max).toBe(0);
    expect(scale.stops[1]?.value).toBeGreaterThan(scale.min);
    expect(scale.stops[1]?.value).toBeLessThan(scale.max);

    const legendColors = new Set(legendGradient(scale).match(/rgb\([^)]*\)/g) ?? []);
    expect(legendColors.size).toBeGreaterThan(2);
  });

  it("keeps distinguishable colors across an inverted-bound scale", () => {
    const scale = buildScale(bucketsFor([10, 12, 15, 20]), { min: 50 });

    expect(colorForValue(scale.min, scale)).not.toBe(colorForValue(scale.max, scale));
  });
});

describe("temperature preset in Celsius", () => {
  it("colors cells and the legend through the normalized Celsius preset without converting values", () => {
    const series = bucketsFor([18, 19.5, 21, 22.5, 24, 25.5]);
    const values = series.map((bucket) => bucket.value);
    const config = normalizeConfig({ entity: "sensor.celsius" }, {
      states: {
        "sensor.celsius": {
          entity_id: "sensor.celsius", state: "21",
          attributes: { device_class: "temperature", unit_of_measurement: "°C" },
        },
      },
      callWS: async <T>() => ({}) as T,
    });
    const scale = buildScale(series, config.scale);
    expect(new Set(series.map((bucket) => colorForValue(bucket.value, scale))).size).toBe(series.length);
    const colors = legendGradient(scale).match(/rgb\([^)]+\)|#[0-9a-f]{6}/gi) ?? [];
    expect(new Set(colors).size).toBeGreaterThan(1);
    expect(series.map((bucket) => bucket.value)).toEqual(values);
    expect(scale.unit).toBe("°");
  });

  it("produces a gradient for a Celsius room instead of one color", () => {
    const celsiusStops = [
      { value: 13, color: "#315f9d" },
      { value: 20, color: "#58a4b0" },
      { value: 24.5, color: "#f2c14e" },
      { value: 29.5, color: "#d94841" },
    ];
    const fahrenheitStops = [
      { value: 55, color: "#315f9d" },
      { value: 68, color: "#58a4b0" },
      { value: 76, color: "#f2c14e" },
      { value: 85, color: "#d94841" },
    ];
    const buckets: BucketValue[] = [18, 19.5, 21, 22.5, 24, 25.5].map((value, index) => ({
      start: new Date(2026, 4, 1 + index),
      end: new Date(2026, 4, 2 + index),
      value,
      quality: "ok",
      source: "statistics",
    }));

    const withFahrenheit = buildScale(buckets, { stops: fahrenheitStops });
    const withCelsius = buildScale(buckets, { stops: celsiusStops });
    const distinct = (scale: ReturnType<typeof buildScale>) =>
      new Set(buckets.map((bucket) => colorForValue(bucket.value, scale))).size;

    expect(distinct(withFahrenheit)).toBe(1);
    expect(distinct(withCelsius)).toBe(buckets.length);
  });
});

describe("canonical scale colors", () => {
  it("requires finite explicit bounds when building a scale directly", () => {
    for (const bound of [NaN, Infinity, -Infinity]) {
      expect(() => buildScale([], { min: bound })).toThrow("scale.min");
      expect(() => buildScale([], { max: bound })).toThrow("scale.max");
    }
  });

  it("interpolates RGB and shorthand hex using the same channels", () => {
    const scale = buildScale([], { stops: [
      { value: 0, color: "rgb(255,0, 0)" }, { value: 1, color: "#00F" },
    ] });
    expect(scale.stops.map((stop) => stop.color)).toEqual(["#ff0000", "#0000ff"]);
    expect(legendGradient(scale, 3)).toBe("rgb(255, 0, 0) 0%, rgb(128, 0, 128) 50%, rgb(0, 0, 255) 100%");
  });

  it("uses canonical colors for single, outside-range and interpolated samples", () => {
    const scale = buildScale([], { min: 0, max: 10 });
    for (const color of [null, 0, "fff", "rgb(1, 2, 300)"]) {
      const stop = { value: 3, color: color as string };
      const single = { ...scale, stops: [stop] };
      expect(legendGradient(single, 2)).toBe("#999999 0%, #999999 100%");
      const pair = { ...scale, stops: [stop, { ...stop, value: 7 }] };
      for (const value of [0, 5, 10]) expect(colorForValue(value, pair)).toBe("#999999");
      expect(() => buildScale([], { stops: [stop] })).toThrow("scale.stops");
    }
    for (const value of [null, NaN, Infinity]) expect(colorForValue(value, scale)).toBe("#7f7f7f");
  });

  it("keeps relative stops, absolute interpolation and sensitivity finite across both extrema", () => {
    const min = -Number.MAX_VALUE;
    const max = Number.MAX_VALUE;
    const relative = buildScale([], { min, max });
    expect(relative.stops.map((stop) => stop.value)).toEqual([min, 0, max]);
    const scale = buildScale([], { min, max, sensitivity: 0.5, stops: [
      { value: min, color: "#000" }, { value: max, color: "#fff" },
    ] });
    expect(legendGradient(scale, 3)).toBe("rgb(64, 64, 64) 0%, rgb(128, 128, 128) 50%, rgb(191, 191, 191) 100%");
  });
});
