import { inferPresetFromEntity, presetScaleForEntity, resolvePreset } from "./presets.ts";
import { normalizeScaleConfig } from "./scale.ts";
import { BUCKET_INTERVALS, BUCKET_VALUES } from "./types.ts";
import type {
  DateRange,
  HassEntity,
  HeatmapCardConfig,
  HeatmapEntityConfig,
  HomeAssistant,
  NormalizedConfig,
  NormalizedEntityConfig,
  ScaleConfig,
} from "./types";
import { normalizeMaxConcurrent } from "./data/request-queue.ts";

const DEFAULT_MAX_CELLS = 5000;
const DEFAULT_RAW_HISTORY_HOURS = 24;
const DEFAULT_REFRESH_INTERVAL = 300;
const DATE_ONLY_RANGE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getEntityState(
  hass: HomeAssistant | undefined,
  entityId: string | undefined,
): HassEntity | undefined {
  return entityId !== undefined && hass?.states && Object.hasOwn(hass.states, entityId)
    ? hass.states[entityId]
    : undefined;
}

export function normalizeConfig(
  config: HeatmapCardConfig,
  hass?: HomeAssistant,
  activeIndex = 0,
): NormalizedConfig {
  requireMapping(config, "config");
  for (const section of [
    "range", "bucket", "data", "missing", "scale", "layout", "navigation", "axes", "tiles", "legend", "tooltip",
  ] as const) {
    if (config[section] !== undefined) requireMapping(config[section], section);
  }
  validateScaleOptions(config.scale, "scale");
  const entities = normalizeEntities(config, hass);
  if (entities.length === 0) {
    throw new Error("Universal Heatmap Card requires entity or entities.");
  }

  // Preset inference (stops, unit, bucket and range defaults) follows the
  // entity actually being shown; an out-of-range index falls back to the
  // first entity rather than leaving the card without a preset.
  const activeEntity =
    (Number.isInteger(activeIndex) && activeIndex >= 0 ? entities[activeIndex] : undefined) ??
    entities[0];
  const stateObj = getEntityState(hass, activeEntity?.entity);
  const scalePresetName = entityPresetName(config.scale?.preset, stateObj);
  const preset = resolvePreset(scalePresetName);

  const bucket = {
    interval: option("bucket.interval", config.bucket?.interval, BUCKET_INTERVALS) ?? preset.bucket.interval,
    value: option("bucket.value", config.bucket?.value, BUCKET_VALUES) ?? preset.bucket.value,
  };

  const range = {
    ...preset.range,
    ...config.range,
    start: normalizeRangeBoundary("start", config.range?.start),
    end: normalizeRangeBoundary("end", config.range?.end),
    align: option("range.align", config.range?.align, ["rolling", "day"]) ?? "day",
  };
  // Home Assistant reports range errors through setConfig before asking for layout.
  positiveNumber("range.hours", range.hours);
  positiveNumber("range.days", range.days);
  calculateRange(range);

  const navigationMode =
    option("navigation.mode", config.navigation?.mode, ["tabs", "arrows", "dropdown", "dots"]) ??
    (entities.length > 8 ? "dropdown" : "tabs");

  return {
    title: typeof config.title === "string" && config.title.trim() ? config.title : undefined,
    debug: option("debug", config.debug, BOOLEANS) ?? false,
    entities,
    range,
    bucket,
    data: {
      provider: option("data.provider", config.data?.provider, ["history", "auto", "statistics"]) ?? "auto",
      prefetch: option("data.prefetch", config.data?.prefetch, BOOLEANS) ?? false,
      max_cells: positiveNumber("data.max_cells", config.data?.max_cells) ?? DEFAULT_MAX_CELLS,
      raw_history_hours:
        positiveNumber("data.raw_history_hours", config.data?.raw_history_hours) ?? DEFAULT_RAW_HISTORY_HOURS,
      refresh_interval: normalizeRefreshInterval(config.data?.refresh_interval),
      defer_until_visible: option("data.defer_until_visible", config.data?.defer_until_visible, BOOLEANS) ?? true,
      max_concurrent_requests: normalizeMaxConcurrent(config.data?.max_concurrent_requests),
    },
    missing: {
      mode: option("missing.mode", config.missing?.mode, ["empty", "zero", "carry_forward"]) ?? "empty",
    },
    scale: {
      ...presetScaleForEntity(preset, stateObj),
      ...normalizeScaleConfig(config.scale ?? {}),
      preset: scalePresetName,
    },
    layout: {
      mode: option("layout.mode", config.layout?.mode, ["auto", "calendar", "day_hour", "compact"]) ?? "auto",
      bound_to_grid: option("layout.bound_to_grid", config.layout?.bound_to_grid, BOOLEAN_OR_AUTO) ?? "auto",
    },
    navigation: {
      mode: navigationMode,
    },
    axes: {
      show: option("axes.show", config.axes?.show, BOOLEANS) ?? true,
      x_labels: option("axes.x_labels", config.axes?.x_labels, BOOLEANS) ?? true,
      y_labels: option("axes.y_labels", config.axes?.y_labels, BOOLEANS) ?? true,
      show_key: option("axes.show_key", config.axes?.show_key, BOOLEANS) ?? false,
    },
    tiles: {
      show_values: option("tiles.show_values", config.tiles?.show_values, BOOLEANS) ?? false,
      show_value_toggle: option("tiles.show_value_toggle", config.tiles?.show_value_toggle, BOOLEANS) ?? false,
    },
    legend: {
      show: option("legend.show", config.legend?.show, BOOLEANS) ?? true,
    },
    tooltip: {
      show: option("tooltip.show", config.tooltip?.show, BOOLEANS) ?? true,
    },
  };
}

function normalizeRefreshInterval(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_REFRESH_INTERVAL;
  }
  return Math.max(0, value);
}

const BOOLEANS = [true, false] as const;
const BOOLEAN_OR_AUTO = [true, false, "auto"] as const;

function option<const T extends string | boolean>(
  field: string, value: unknown, allowed: readonly T[],
): T | undefined {
  if (value === undefined) return undefined;
  const match = allowed.find((item) => item === value);
  if (match === undefined) {
    throw new Error(`${field} must be one of ${allowed.join(", ")}.`);
  }
  return match;
}

function requireMapping(value: unknown, field: string): void {
  if (Object.prototype.toString.call(value) !== "[object Object]") {
    throw new Error(`${field} must be an object.`);
  }
}

function positiveNumber(field: string, value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${field} must be a finite positive number.`);
  }
  return value;
}

function normalizeRangeBoundary(field: "start" | "end", value: unknown): string | undefined {
  if (value === undefined || (typeof value === "string" && value.trim() !== "")) return value;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();
  throw new Error(`range.${field} must be a date string or a valid timestamp.`);
}

function validateScaleOptions(scale: ScaleConfig | undefined, field: string): void {
  option(`${field}.ignore_zero`, scale?.ignore_zero, BOOLEAN_OR_AUTO);
  option(`${field}.invert`, scale?.invert, BOOLEANS);
}

function normalizeEntities(
  config: HeatmapCardConfig,
  hass?: HomeAssistant,
): NormalizedEntityConfig[] {
  if (config.entities !== undefined && !Array.isArray(config.entities)) {
    throw new Error("entities must be an array.");
  }
  const source = config.entities?.length
    ? config.entities
    : config.entity !== undefined
      ? [{ entity: config.entity }]
      : [];

  return source.map((entry, index) => {
    const field = config.entities?.length ? `entities[${index}]` : "entity";
    if (typeof entry !== "string") requireMapping(entry, field);
    const entityConfig: HeatmapEntityConfig =
      typeof entry === "string" ? { entity: entry } : entry;
    const entityId = entityConfig.entity;
    if (typeof entityId !== "string" || !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(entityId)) {
      throw new Error(`${field} must be a single domain.object_id entity ID.`);
    }
    if (entityConfig.scale !== undefined) {
      requireMapping(entityConfig.scale, `${field}.scale`);
      validateScaleOptions(entityConfig.scale, `${field}.scale`);
    }
    const stateObj = getEntityState(hass, entityId);
    const friendlyName =
      entityConfig.name ??
      (stateObj && hass?.formatEntityName
        ? hass.formatEntityName(stateObj)
        : stateObj?.attributes.friendly_name
        ? String(stateObj.attributes.friendly_name)
        : entityConfig.entity);

    const scale = resolveEntityScale(entityConfig.scale, stateObj);

    return {
      ...entityConfig,
      ...(scale ? { scale } : {}),
      name: friendlyName,
    };
  });
}

function entityPresetName(name: string | undefined, stateObj?: HassEntity): string {
  return name == null || name === "auto" ? inferPresetFromEntity(stateObj) : name;
}

// A per-entity `scale.preset` is documented and round-tripped by the editor,
// but buildScale only reads concrete keys, so the name has to be expanded
// here. The card merges `{ ...config.scale, ...entity.scale }`, so the
// preset's shape-defining keys are pinned explicitly (undefined included):
// without that, a card-level preset's unit, bounds or stops would leak into
// an entity whose own preset leaves them open.
function resolveEntityScale(
  scale: ScaleConfig | undefined,
  stateObj?: HassEntity,
): ScaleConfig | undefined {
  if (!scale) return scale;
  const normalized = normalizeScaleConfig(scale);
  if (!scale.preset) return normalized;

  const preset = entityPresetName(scale.preset, stateObj);
  return {
    min: undefined,
    max: undefined,
    unit: undefined,
    stops: undefined,
    ...presetScaleForEntity(resolvePreset(preset), stateObj),
    ...normalized,
    preset,
  };
}

export function calculateRange(range: NormalizedConfig["range"], now = new Date()): DateRange {
  const dayAligned = range.align === "day" && !range.end;
  const end = range.end ? parseRangeDate(range.end) : dayAligned ? startOfNextLocalDay(now) : now;
  let start: Date;

  if (range.start) {
    start = parseRangeDate(range.start);
  } else if (typeof range.hours === "number") {
    // Day-aligned windows count local wall-clock hours (like subtractLocalDays)
    // so the window still starts at local midnight on 23- and 25-hour DST days.
    start = dayAligned
      ? subtractLocalHours(end, range.hours)
      : new Date(end.getTime() - range.hours * 60 * 60 * 1000);
  } else {
    const days = typeof range.days === "number" ? range.days : 30;
    start = dayAligned ? subtractLocalDays(end, days) : new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error("Universal Heatmap Card has an invalid range date.");
  }
  if (start >= end) {
    throw new Error("Universal Heatmap Card range start must be before end.");
  }

  return { start, end };
}

function parseRangeDate(value: string): Date {
  const dateOnly = DATE_ONLY_RANGE_PATTERN.exec(value);
  if (!dateOnly) {
    return new Date(value);
  }

  const [, year = "0", month = "1", day = "1"] = dateOnly;
  const expectedYear = Number(year);
  const expectedMonth = Number(month) - 1;
  const expectedDay = Number(day);
  const result = new Date(0);
  result.setFullYear(expectedYear, expectedMonth, expectedDay);
  result.setHours(0, 0, 0, 0);
  if (
    result.getFullYear() !== expectedYear ||
    result.getMonth() !== expectedMonth ||
    result.getDate() !== expectedDay
  ) {
    return new Date(Number.NaN);
  }
  return result;
}

function startOfNextLocalDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  next.setDate(next.getDate() + 1);
  return next;
}

function subtractLocalDays(date: Date, days: number): Date {
  const result = new Date(date);
  const wholeDays = Math.trunc(days);
  result.setDate(result.getDate() - wholeDays);
  return subtractLocalHours(result, (days - wholeDays) * 24);
}

function subtractLocalHours(date: Date, hours: number): Date {
  const wholeHours = Math.trunc(hours);
  const result = new Date(date);
  result.setHours(result.getHours() - wholeHours);
  return new Date(result.getTime() - (hours - wholeHours) * 60 * 60 * 1000);
}

export function estimateCellCount(config: NormalizedConfig, now = new Date()): number {
  return estimateCellCountForRange(calculateRange(config.range, now), config.bucket.interval);
}

export function estimateCellCountForRange(range: DateRange, interval: NormalizedConfig["bucket"]["interval"]): number {
  const hours = (range.end.getTime() - range.start.getTime()) / 3_600_000;

  switch (interval) {
    case "5minute":
      return Math.ceil(hours * 12);
    case "hour":
      return Math.ceil(hours);
    case "day":
      return Math.ceil(hours / 24);
    case "week":
      return Math.ceil(hours / (24 * 7));
    case "month":
      return Math.ceil(hours / (24 * 30));
    default:
      return Math.ceil(hours / 24);
  }
}
