import { restoreTimeZone, withTimeZone } from "./helpers/tz";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calculateRange, normalizeConfig } from "../src/config";
import { generateBucketWindows } from "../src/data/buckets";
import {
  canvasGapForInterval,
  canvasWidthForContainer,
  countDailyGridRows,
  countMonthlyGridRows,
  estimateCardChromeHeight,
  columnsForInterval,
  countHourlyGridRows,
  estimateCanvasHeight,
  estimateGridRows,
  estimateMasonryCardSize,
  estimateSectionGridRows,
  fitCanvasColumns,
  placeBucketsOnGrid,
  rowLabelWidthForInterval,
  sectionRowsForHeight,
  sectionSpanHeight,
  utcOffsetLabel,
} from "../src/layout";

describe("sections layout estimates", () => {
  const now = new Date(2026, 4, 15, 12);

  it("keeps the complete grid inside the bitmap across widths, axes and value modes", () => {
    for (const interval of ["5minute", "hour", "day", "week", "month"] as const) {
      const cols = columnsForInterval(interval, 288);
      for (const width of [1, 47, 48, 49, 72, 100, 120, 160, 208, 260, 448, 528, 560, 640, 900]) {
        for (const rowLabels of [false, true]) {
          for (const reserveValues of [false, true]) {
            const fit = fitCanvasColumns({
              width, cols, interval, labelWidth: rowLabels ? rowLabelWidthForInterval(interval) : 0, reserveValues,
            });
            expect(fit.width).toBe(Math.max(48, width));
            expect(fit.cell).toBeGreaterThanOrEqual(1);
            expect(fit.labelWidth + cols * fit.cell + (cols - 1) * fit.gap).toBeLessThanOrEqual(fit.width);
          }
        }
      }
    }
  });

  it.each([
    { interval: "hour" as const, width: 208, height: 22 },
    { interval: "5minute" as const, width: 448, height: 52 },
    { interval: "5minute" as const, width: 528, height: 64 },
  ])("estimates a width-fitted $interval grid at $width px", ({ interval, width, height }) => {
    for (const tiles of [{}, { show_values: true }, { show_value_toggle: true }]) {
      const config = normalizeConfig({
        entity: "sensor.a", range: { start: "2026-01-01", end: "2026-01-02" },
        bucket: { interval }, tiles,
      });
      expect(estimateCanvasHeight(config, width, now)).toBe(height);
    }
  });

  it("reserves a wider gutter for dated 5-minute row start labels", () => {
    expect(rowLabelWidthForInterval("5minute")).toBeGreaterThanOrEqual(120);
    expect(rowLabelWidthForInterval("hour")).toBe(58);
    expect(canvasGapForInterval("5minute")).toBe(2);
    expect(
      rowLabelWidthForInterval("5minute") +
        48 * 7 +
        47 * canvasGapForInterval("5minute"),
    ).toBeLessThanOrEqual(560);
  });

  it.each([NaN, Infinity, -Infinity, 0, -1])("falls back to usable dimensions for %s", (value) => {
    expect(canvasWidthForContainer(value)).toBe(48);
    expect(sectionSpanHeight(value)).toBe(56);
    expect(columnsForInterval("week", value)).toBe(1);
    const fit = fitCanvasColumns({ width: value, cols: value, interval: "week", labelWidth: value, reserveValues: false });
    expect(fit).toMatchObject({ width: 48, cell: 22, labelWidth: 0 });
    expect(Number.isFinite(fit.gap)).toBe(true);
    const placement = placeBucketsOnGrid([{ start: new Date(0) }], "week", value);
    expect(placement).toMatchObject({ cols: 1, rows: 1, cells: [{ row: 0, col: 0 }] });
  });

  it("handles invalid and empty calendar ranges", () => {
    const date = new Date(0);
    const invalid = new Date(NaN);
    for (const range of [{ start: invalid, end: date }, { start: date, end: invalid }, { start: date, end: date }]) {
      expect(countDailyGridRows(range)).toBe(1);
      expect(countMonthlyGridRows(range)).toBe(1);
    }
    expect(utcOffsetLabel(invalid)).toBe("");
    for (const interval of ["day", "month", "hour"] as const) {
      const placed = placeBucketsOnGrid([{ start: invalid }, { start: date }], interval);
      expect(placed.rows).toBe(1);
      expect(placed.cells).toHaveLength(1);
      expect(placed.cells[0]).toMatchObject({ index: 1, row: 0 });
      expect(Number.isFinite(placed.cells[0]?.col)).toBe(true);
    }
  });

  it.each([
    { interval: "5minute" as const, hours: 24, minute: 3 },
    { interval: "5minute" as const, hours: 24, minute: 0 },
    { interval: "week" as const, hours: 7 * 24 * 5, minute: 0 },
    { interval: "week" as const, hours: 7 * 24 * 10, minute: 0 },
    { interval: "week" as const, hours: 7 * 24 * 11, minute: 0 },
  ])("sizes a rolling $hours-hour $interval grid from its aligned buckets at minute $minute", ({ interval, hours, minute }) => {
    const now = new Date(2026, 4, 13, 12, minute);
    const config = normalizeConfig({
      entity: "sensor.a", range: { hours, align: "rolling" }, bucket: { interval },
    });
    const windows = generateBucketWindows(calculateRange(config.range, now), interval);
    const { rows, cols } = placeBucketsOnGrid(windows, interval);
    expect(estimateGridRows(config, now)).toBe(rows);
    for (const width of [73, 560]) {
      const fit = fitCanvasColumns({
        width, cols, interval, labelWidth: rowLabelWidthForInterval(interval), reserveValues: false,
      });
      const height = 18 + rows * fit.cell + (rows - 1) * fit.gap;
      expect(estimateCanvasHeight(config, width, now)).toBe(height);
      if (width === 560) {
        const total = height + estimateCardChromeHeight(config);
        expect(estimateSectionGridRows(config, {}, now)).toBe(Math.max(4, Math.min(12, sectionRowsForHeight(total))));
      }
    }
  });

  it("uses Home Assistant's documented section row math", () => {
    expect(sectionSpanHeight(1)).toBe(56);
    expect(sectionSpanHeight(5)).toBe(312);
    expect(sectionRowsForHeight(312)).toBe(5);
    expect(sectionRowsForHeight(313)).toBe(6);
  });

  it("estimates hourly section cards from rendered content height", () => {
    const config = normalizeConfig({
      entities: [
        "sensor.room_temperature",
        "sensor.room_temperature_2",
        "sensor.room_temperature_3",
        "sensor.room_temperature_4",
      ],
      range: { days: 14 },
      bucket: { interval: "hour", value: "mean" },
      scale: { preset: "temperature" },
      navigation: { mode: "tabs" },
    });

    expect(estimateSectionGridRows(config, {}, now)).toBe(9);
  });

  it("keeps daily diagnostic cards shorter than dense hourly cards", () => {
    const daily = normalizeConfig({
      entity: "sensor.attic_temp_sensor_battery",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "battery" },
    });
    const hourly = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 14 },
      bucket: { interval: "hour", value: "mean" },
      scale: { preset: "temperature" },
    });

    expect(estimateSectionGridRows(daily, {}, now)).toBeLessThan(estimateSectionGridRows(hourly, {}, now));
    expect(estimateMasonryCardSize(hourly, {}, now)).toBeGreaterThan(estimateSectionGridRows(hourly, {}, now));
  });

  it("reserves larger cells when tile values are enabled", () => {
    const plain = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "temperature" },
    });
    const withValues = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "temperature" },
      tiles: { show_values: true },
    });

    expect(estimateCanvasHeight(withValues, 640, now)).toBeGreaterThan(estimateCanvasHeight(plain, 640, now));
    expect(estimateMasonryCardSize(withValues, {}, now)).toBeGreaterThanOrEqual(estimateMasonryCardSize(plain, {}, now));
  });

  it("reserves value-label room when the on-card toggle is enabled", () => {
    const plain = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "temperature" },
    });
    const withToggle = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "temperature" },
      tiles: { show_value_toggle: true },
    });

    expect(estimateCanvasHeight(withToggle, 640, now)).toBeGreaterThan(estimateCanvasHeight(plain, 640, now));
  });
});

describe("hour grid placement across DST transitions (America/New_York)", () => {
  const originalTz = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "America/New_York";
  });

  afterAll(() => restoreTimeZone(originalTz));

  function hourBuckets(startIso: string, count: number): Array<{ start: Date }> {
    const startMs = new Date(startIso).getTime();
    return Array.from({ length: count }, (_, index) => ({
      start: new Date(startMs + index * 3_600_000),
    }));
  }

  it("estimates the same two rows rendered by a rolling 24-hour window crossing midnight", () => {
    const now = new Date(2026, 4, 2, 12, 0, 0, 0);
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { hours: 24, align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
    });
    const windows = generateBucketWindows(calculateRange(config.range, now), "hour");
    const rendered = placeBucketsOnGrid(windows, "hour");

    expect(rendered.rows).toBe(2);
    expect(estimateGridRows(config, now)).toBe(rendered.rows);
    expect(estimateCanvasHeight(config, 560, now)).toBe(57);
  });

  it("counts rolling five-minute windows starting in the second fall-back hour", () => {
    const config = normalizeConfig({
      entity: "sensor.a", bucket: { interval: "5minute" },
      range: { start: "2026-11-01T01:03:00-05:00", end: "2026-11-01T05:00:00-05:00" },
    });
    const now = new Date("2026-11-02T00:00:00Z");
    const windows = generateBucketWindows(calculateRange(config.range, now), "5minute");
    expect(windows).toHaveLength(48);
    expect(estimateGridRows(config, now)).toBe(placeBucketsOnGrid(windows, "5minute").rows);
    expect(estimateGridRows(config, now)).toBe(1);
  });

  it("counts hourly calendar rows without materializing every bucket", () => {
    const range = calculateRange({
      start: "1900-01-01",
      end: "2100-01-01",
      align: "rolling",
    });

    expect(countHourlyGridRows(range)).toBe(73_049);
  });

  it("counts years below 100 without Date.UTC's 1900 offset", () => {
    const range = calculateRange({
      start: "0099-12-31",
      end: "0100-01-02",
      align: "rolling",
    });

    expect(countHourlyGridRows(range)).toBe(2);
  });

  it("matches rendered rows across representative local time-zone transitions", () => {
    const cases = [
      { tz: "America/New_York", start: "2026-03-07T12:34:00", end: "2026-03-10T07:11:00" },
      { tz: "Europe/Berlin", start: "2026-10-24T12:34:00", end: "2026-10-27T07:11:00" },
      { tz: "Asia/Kathmandu", start: "2026-05-01T23:59:00", end: "2026-05-02T00:01:00" },
      { tz: "Pacific/Apia", start: "2011-12-28T12:34:00", end: "2012-01-02T07:11:00" },
    ];

    for (const { tz, start, end } of cases) {
      withTimeZone(tz, () => {
        const range = calculateRange({ start, end, align: "rolling" });
        const windows = generateBucketWindows(range, "hour");
        const rendered = placeBucketsOnGrid(windows, "hour");
        expect(countHourlyGridRows(range), tz).toBe(rendered.rows);
      });
    }
  });

  it("estimates the same single row rendered by a 25-hour fall-back day", () => {
    const now = new Date(2026, 10, 1, 12, 0, 0, 0);
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { start: "2026-11-01", end: "2026-11-02", align: "rolling" },
      bucket: { interval: "hour", value: "mean" },
    });
    const windows = generateBucketWindows(calculateRange(config.range, now), "hour");
    const rendered = placeBucketsOnGrid(windows, "hour");

    expect(windows).toHaveLength(25);
    expect(rendered.rows).toBe(1);
    expect(estimateGridRows(config, now)).toBe(rendered.rows);
    expect(estimateCanvasHeight(config, 560, now)).toBe(36);
  });

  it("leaves the nonexistent spring-forward 2am column blank", () => {
    const placement = placeBucketsOnGrid(hourBuckets("2026-03-08T05:00:00Z", 23), "hour");

    expect(placement.rows).toBe(1);
    expect(placement.cols).toBe(24);
    expect(placement.cells).toHaveLength(23);
    expect(placement.cells.map((cell) => cell.col)).not.toContain(2);
    expect(placement.cells.every((cell) => cell.row === 0 && cell.slots === 1)).toBe(true);
    expect(placement.cells[1]).toMatchObject({ index: 1, col: 1 });
    expect(placement.cells[2]).toMatchObject({ index: 2, col: 3 });
    expect(placement.cells[22]).toMatchObject({ index: 22, col: 23 });
  });

  it("splits the repeated fall-back 1am hour into two logical cells", () => {
    const placement = placeBucketsOnGrid(hourBuckets("2026-11-01T04:00:00Z", 25), "hour");

    expect(placement.rows).toBe(1);
    expect(placement.cells).toHaveLength(25);
    const oneAm = placement.cells.filter((cell) => cell.col === 1);
    expect(oneAm).toHaveLength(2);
    expect(oneAm[0]).toMatchObject({ index: 1, slot: 0, slots: 2 });
    expect(oneAm[1]).toMatchObject({ index: 2, slot: 1, slots: 2 });
    expect(new Set(placement.cells.map((cell) => cell.col)).size).toBe(24);
  });

  it("does not shift later days after a spring-forward day", () => {
    const placement = placeBucketsOnGrid(hourBuckets("2026-03-07T05:00:00Z", 71), "hour");

    expect(placement.rows).toBe(3);
    expect(placement.cells[47]).toMatchObject({ row: 2, col: 0 });
    expect(placement.cells[70]).toMatchObject({ row: 2, col: 23 });
    expect(placement.cells.filter((cell) => cell.row === 1)).toHaveLength(23);
  });

  it("places daily buckets under their local weekday column, one row per week", () => {
    // Friday, May 1, 2026 through Saturday, May 9, 2026.
    const placement = placeBucketsOnGrid(
      Array.from({ length: 9 }, (_, index) => ({ start: new Date(2026, 4, 1 + index) })),
      "day",
    );

    expect(placement.cols).toBe(7);
    expect(placement.rows).toBe(2);
    expect(placement.cells[0]).toMatchObject({ index: 0, row: 0, col: 4, slot: 0, slots: 1 });
    expect(placement.cells[2]).toMatchObject({ index: 2, row: 0, col: 6, slot: 0, slots: 1 });
    expect(placement.cells[3]).toMatchObject({ index: 3, row: 1, col: 0, slot: 0, slots: 1 });
    expect(placement.cells[8]).toMatchObject({ index: 8, row: 1, col: 5, slot: 0, slots: 1 });
  });

  it("places monthly buckets under their calendar month column, one row per year", () => {
    // September 2025 through September 2026.
    const placement = placeBucketsOnGrid(
      Array.from({ length: 13 }, (_, index) => ({ start: new Date(2025, 8 + index, 1) })),
      "month",
    );

    expect(placement.cols).toBe(12);
    expect(placement.rows).toBe(2);
    expect(placement.cells[0]).toMatchObject({ index: 0, row: 0, col: 8, slot: 0, slots: 1 });
    expect(placement.cells[4]).toMatchObject({ index: 4, row: 1, col: 0, slot: 0, slots: 1 });
    expect(placement.cells[12]).toMatchObject({ index: 12, row: 1, col: 8, slot: 0, slots: 1 });
  });

  it("keeps sequential placement for 5-minute and weekly intervals", () => {
    // Starts on Friday, May 1, 2026 so weekday placement would not match.
    const fiveMinute = placeBucketsOnGrid(
      Array.from({ length: 50 }, (_, index) => ({ start: new Date(2026, 4, 1, 0, index * 5) })),
      "5minute",
    );
    expect(fiveMinute.cols).toBe(48);
    expect(fiveMinute.rows).toBe(2);
    expect(fiveMinute.cells[0]).toMatchObject({ row: 0, col: 0, slot: 0, slots: 1 });
    expect(fiveMinute.cells[48]).toMatchObject({ row: 1, col: 0, slot: 0, slots: 1 });

    const weekly = placeBucketsOnGrid(
      Array.from({ length: 9 }, (_, index) => ({ start: new Date(2026, 4, 1 + index * 7) })),
      "week",
      4,
    );
    expect(weekly.cols).toBe(4);
    expect(weekly.rows).toBe(3);
    expect(weekly.cells[0]).toMatchObject({ row: 0, col: 0, slot: 0, slots: 1 });
    expect(weekly.cells[5]).toMatchObject({ row: 1, col: 1, slot: 0, slots: 1 });
    expect(weekly.cells[8]).toMatchObject({ row: 2, col: 0, slot: 0, slots: 1 });
  });

  it("estimates the same rows rendered by daily and monthly grids", () => {
    const cases: Array<{
      interval: "day" | "month";
      range: Record<string, unknown>;
      now: Date;
    }> = [
      // 30 day-aligned days ending on each weekday, including a DST change.
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 4, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 5, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 6, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 7, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 8, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 9, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 4, 10, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 2, 20, 12) },
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 10, 15, 12) },
      // Across a year boundary.
      { interval: "day", range: { days: 30, align: "day" }, now: new Date(2026, 0, 10, 12) },
      { interval: "day", range: { days: 30, align: "rolling" }, now: new Date(2026, 0, 10, 12, 34) },
      // Monthly ranges.
      { interval: "month", range: { days: 365, align: "day" }, now: new Date(2026, 8, 27, 12) },
      { interval: "month", range: { days: 365, align: "rolling" }, now: new Date(2026, 0, 1, 0, 30) },
      { interval: "month", range: { days: 30, align: "day" }, now: new Date(2026, 5, 15, 12) },
    ];

    for (const { interval, range, now } of cases) {
      const config = normalizeConfig({
        entity: "sensor.room_temperature",
        range,
        bucket: { interval, value: "mean" },
      });
      const windows = generateBucketWindows(calculateRange(config.range, now), interval);
      const rendered = placeBucketsOnGrid(windows, interval);
      const label = `${interval} ${JSON.stringify(range)} ${now.toString()}`;

      expect(estimateGridRows(config, now), label).toBe(rendered.rows);
    }
  });

  it("labels the UTC offset of a bucket for repeated-hour tooltips", () => {
    expect(utcOffsetLabel(new Date("2026-11-01T05:00:00Z"))).toBe("UTC-04:00");
    expect(utcOffsetLabel(new Date("2026-11-01T06:00:00Z"))).toBe("UTC-05:00");
  });
});

it("reserves canvas height only for admitted grids", () => {
  const config = normalizeConfig({
    entity: "sensor.example", bucket: { interval: "hour" }, range: { hours: 24 },
    data: { max_cells: 1 },
  });
  expect(estimateCanvasHeight(config)).toBe(0);
  config.data.max_cells = 24;
  expect(estimateCanvasHeight(config)).toBeGreaterThan(0);
  expect(estimateMasonryCardSize(config, { warning: true, emptyGrid: true })).toBeLessThan(
    estimateMasonryCardSize(config, { warning: true }),
  );
});
