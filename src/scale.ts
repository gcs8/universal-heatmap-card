import { numberFormat } from "./locale.ts";
import type { BucketValue, ColorStop, ScaleConfig, ScaleModel } from "./types";

const DEFAULT_STOPS: ColorStop[] = [
  { value: 0, color: "#3a6ea5" },
  { value: 0.5, color: "#6fbf73" },
  { value: 1, color: "#f6c85f" },
];

const FALLBACK_COLOR = "#999999";
const numberFormats = new Map<string, Intl.NumberFormat>();
const parsedStops = new WeakMap<ColorStop, StopColor>();

interface StopColor {
  color: string;
  rgb: Rgb | null;
  canonical: string;
  darkText: boolean;
}

export interface CellColor {
  fill: string;
  darkText: boolean;
}

const scratchColor: CellColor = { fill: FALLBACK_COLOR, darkText: false };

export function normalizeScaleConfig(scale: ScaleConfig): ScaleConfig {
  for (const bound of ["min", "max"] as const) {
    if (scale[bound] !== undefined && !Number.isFinite(scale[bound])) {
      throw new Error(`scale.${bound} must be a finite number.`);
    }
  }
  if (scale.stops === undefined) {
    return scale;
  }
  if (!Array.isArray(scale.stops)) {
    throw new Error("scale.stops must be an array.");
  }

  const stops = Array.from(scale.stops, (stop) => {
    if (!stop || typeof stop !== "object" || Array.isArray(stop) || !Number.isFinite(stop.value)) {
      throw new Error("Each scale.stops entry must have a finite numeric value.");
    }
    const color = canonicalColor(stop.color);
    if (!color) {
      throw new Error("Each scale.stops color must be #rgb, #rrggbb or rgb(r, g, b).");
    }
    return { ...stop, value: stop.value, color };
  });
  return { ...scale, stops };
}

export function buildScale(buckets: BucketValue[], options: ScaleConfig): ScaleModel {
  const config = normalizeScaleConfig(options);
  const fixed = Number.isFinite(config.min) && Number.isFinite(config.max);
  const clip = fixed ? null : normalizeOutlierClip(config.outlier_clip);
  const values: number[] | undefined = clip ? [] : undefined;
  let minValue = Infinity;
  let maxValue = -Infinity;
  let minNonZero = Infinity;
  let maxNonZero = -Infinity;
  for (const { value } of buckets) {
    if (value === null || !Number.isFinite(value)) continue;
    // Stable sort used the first minimum and last maximum (including signed zero).
    if (value < minValue) minValue = value;
    if (value >= maxValue) maxValue = value;
    if (!fixed && value !== 0) {
      if (value < minNonZero) minNonZero = value;
      if (value > maxNonZero) maxNonZero = value;
    }
    values?.push(value);
  }
  // Ignoring zero must only drop zeros. Negative values are real data and stay
  // in the domain; the auto heuristic is meant for non-negative sensors only.
  const ignoreZero =
    config.ignore_zero === true ||
    (config.ignore_zero !== false && minValue === 0 && maxValue > 0);
  const dataMin = ignoreZero ? minNonZero : minValue;
  const dataMax = ignoreZero ? maxNonZero : maxValue;
  const { min, max } = fixed
    ? resolveBounds(config, 0, 1)
    : calculateDataRange(config, dataMin, dataMax, clip, ignoreZero ? values?.filter((v) => v !== 0) : values);
  const rawStops = config.stops?.length ? config.stops : DEFAULT_STOPS;
  const stops = normalizeStops(rawStops, min, max, config.invert ?? false);
  const sensitivity = normalizeSensitivity(config.sensitivity);

  return {
    min,
    max,
    unit: config.unit,
    sensitivity,
    stops,
    clippedLow: minValue < min,
    clippedHigh: maxValue > max,
  };
}

export function resolveCellColor(
  value: number | null,
  scale: ScaleModel,
  out: CellColor,
): CellColor {
  if (value === null || !Number.isFinite(value)) {
    out.fill = "#7f7f7f";
    out.darkText = false;
    return out;
  }

  const clipped = valueToSensitiveScaleValue(value, scale);
  const stops = scale.stops;

  if (stops.length === 0) {
    out.fill = FALLBACK_COLOR;
    out.darkText = false;
    return out;
  }
  if (stops.length === 1) {
    const stop = stopColor(stops[0]!);
    out.fill = stop.canonical;
    out.darkText = stop.darkText;
    return out;
  }

  for (let index = 0; index < stops.length - 1; index += 1) {
    const left = stops[index];
    const right = stops[index + 1];
    if (!left || !right) {
      continue;
    }
    if (clipped >= left.value && clipped <= right.value) {
      const t = positionInRange(clipped, left.value, right.value);
      const a = stopColor(left).rgb;
      const b = stopColor(right).rgb;
      if (!a || !b || !Number.isFinite(t)) {
        out.fill = FALLBACK_COLOR;
        out.darkText = false;
        return out;
      }
      const r = Math.round(a.r + (b.r - a.r) * t);
      const g = Math.round(a.g + (b.g - a.g) * t);
      const blue = Math.round(a.b + (b.b - a.b) * t);
      out.fill = `rgb(${r}, ${g}, ${blue})`;
      out.darkText = (0.2126 * r + 0.7152 * g + 0.0722 * blue) / 255 > 0.62;
      return out;
    }
  }

  const edge = clipped < (stops[0]?.value ?? scale.min) ? stops[0] : stops[stops.length - 1];
  if (!edge) {
    out.fill = FALLBACK_COLOR;
    out.darkText = false;
    return out;
  }
  const stop = stopColor(edge);
  out.fill = stop.canonical;
  out.darkText = stop.darkText;
  return out;
}

export function colorForValue(value: number | null, scale: ScaleModel): string {
  return resolveCellColor(value, scale, scratchColor).fill;
}

export function legendGradient(scale: ScaleModel, samples = 18): string {
  const count = Math.max(2, samples);
  return Array.from({ length: count }, (_unused, index) => {
    const position = index / (count - 1);
    const value = valueAtPosition(scale.min, scale.max, position);
    return `${colorForValue(value, scale)} ${position * 100}%`;
  }).join(", ");
}

export function formatValue(value: number | null, scale: ScaleModel, locale?: string): string {
  if (value === null || !Number.isFinite(value)) {
    return "missing";
  }

  const absolute = Math.abs(value);
  const maximumFractionDigits = absolute >= 100 ? 0 : absolute >= 10 ? 1 : 2;
  const normalized = absolute < 0.5 * 10 ** -maximumFractionDigits ? 0 : value;
  const key = locale === undefined ? String(maximumFractionDigits) : `${maximumFractionDigits}:${locale}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = numberFormat(locale, { maximumFractionDigits });
    if (numberFormats.size >= 32) numberFormats.clear();
    numberFormats.set(key, format);
  }
  const formatted = format.format(normalized);

  return scale.unit ? `${formatted} ${scale.unit}` : formatted;
}

// A fixed bound can sit entirely on the wrong side of the observed data
// (scale.min above every value, or scale.max below every value). Taking the
// free bound straight from the data would then give max <= min, which makes
// normalizeStops re-sort relative stops across a negative span (reversing the
// palette), collapses every cell to one color, and prints the legend
// high-to-low. Keep the operator's fixed bound and widen the free one instead;
// clippedLow/clippedHigh then reports the data that falls outside.
function resolveBounds(
  config: ScaleConfig,
  dataMin: number,
  dataMax: number,
): { min: number; max: number } {
  const minFixed = typeof config.min === "number";
  const maxFixed = typeof config.max === "number";
  const min = minFixed ? (config.min as number) : dataMin;
  const max = maxFixed ? (config.max as number) : dataMax;

  if (max > min) {
    return { min, max };
  }

  if (!maxFixed) {
    return resolveWidenedBounds(min, true);
  }
  if (!minFixed) {
    return resolveWidenedBounds(max, false);
  }

  // Both bounds fixed and not ascending: keep min fixed, widen max upward.
  return resolveWidenedBounds(min, true);
}

function resolveWidenedBounds(
  bound: number,
  preferHigher: boolean,
): { min: number; max: number } {
  const magnitude = Math.abs(bound);
  const delta = magnitude * Number.EPSILON * 4;
  // Preserve a useful gradient at zero and subnormal magnitudes. A single
  // Number.MIN_VALUE step has no representable midpoint for relative stops.
  const widenAmount = delta > 0 && Number.isFinite(delta) ? delta : 1;
  const higher = bound + widenAmount;
  const lower = bound - widenAmount;

  if (preferHigher && Number.isFinite(higher) && higher > bound) {
    return { min: bound, max: higher };
  }
  if (Number.isFinite(lower) && lower < bound) {
    return { min: lower, max: bound };
  }
  if (Number.isFinite(higher) && higher > bound) {
    return { min: bound, max: higher };
  }

  // A finite bound always has a finite neighbour in at least one direction.
  return { min: bound - 1, max: bound + 1 };
}

function normalizeStops(
  stops: ColorStop[],
  min: number,
  max: number,
  invert: boolean,
): ColorStop[] {
  const useRelativeStops = stops.every((stop) => stop.value >= 0 && stop.value <= 1);
  return stops.map((stop) => {
    if (useRelativeStops) {
      const fraction = invert ? 1 - stop.value : stop.value;
      return { ...stop, value: valueAtPosition(min, max, fraction) };
    }
    if (!invert) {
      stopColor(stop);
      return stop;
    }
    // Subtract from the nearer endpoint first to avoid overflowing min + max.
    const value = stop.value - min < max - stop.value
      ? max - (stop.value - min)
      : min + (max - stop.value);
    const mirrored = { ...stop, value };
    stopColor(mirrored);
    return mirrored;
  }).sort((a, b) => a.value - b.value);
}

function calculateDataRange(
  config: ScaleConfig,
  min: number,
  max: number,
  clip: ReturnType<typeof normalizeOutlierClip>,
  values: number[] | undefined,
): { min: number; max: number } {
  if (min === Infinity) return resolveBounds(config, 0, 1);
  if (clip && values) {
    const sorted = values.sort((a, b) => a - b);
    const low = percentileNearest(sorted, clip.low);
    const high = percentileNearest(sorted, clip.high);
    if (high > low) return resolveBounds(config, low, high);
  }
  return resolveBounds(config, min, max);
}

function normalizeOutlierClip(
  outlierClip: ScaleConfig["outlier_clip"],
): { low: number; high: number } | null {
  if (typeof outlierClip === "number") {
    if (!Number.isFinite(outlierClip) || outlierClip <= 0) {
      return null;
    }
    const amount = clamp(outlierClip, 0, 49);
    return { low: amount, high: 100 - amount };
  }

  if (!Array.isArray(outlierClip) || outlierClip.length !== 2) {
    return null;
  }

  const low = Number(outlierClip[0]);
  const high = Number(outlierClip[1]);
  if (!Number.isFinite(low) || !Number.isFinite(high) || high <= low) {
    return null;
  }
  return {
    low: clamp(low, 0, 100),
    high: clamp(high, 0, 100),
  };
}

function percentileNearest(sortedValues: number[], percentile: number): number {
  if (sortedValues.length === 0) {
    return 0;
  }
  const index = clamp(
    Math.ceil((percentile / 100) * sortedValues.length) - 1,
    0,
    sortedValues.length - 1,
  );
  return sortedValues[index] ?? sortedValues[0] ?? 0;
}

function normalizeSensitivity(sensitivity: number | undefined): number {
  if (typeof sensitivity !== "number" || !Number.isFinite(sensitivity) || sensitivity <= 0) {
    return 1;
  }
  return clamp(sensitivity, 0.1, 5);
}

function valueAtPosition(min: number, max: number, position: number): number {
  if (position === 0) return min;
  if (position === 1) return max;
  const span = max - min;
  return Number.isFinite(span)
    ? min + position * span
    : min * (1 - position) + max * position;
}

function positionInRange(value: number, min: number, max: number): number {
  if (min === max) return 0;
  const span = max - min;
  // Halving both differences preserves the fraction across opposite finite extrema.
  return Number.isFinite(span)
    ? (value - min) / span
    : (value / 2 - min / 2) / (max / 2 - min / 2);
}

function valueToSensitiveScaleValue(value: number, scale: ScaleModel): number {
  const clipped = clamp(value, scale.min, scale.max);
  const position = positionInRange(clipped, scale.min, scale.max);
  const sensitivePosition = clamp(0.5 + (position - 0.5) * scale.sensitivity, 0, 1);
  return valueAtPosition(scale.min, scale.max, sensitivePosition);
}

function stopColor(stop: ColorStop): StopColor {
  const cached = parsedStops.get(stop);
  if (cached && cached.color === stop.color) return cached;
  const rgb = parseColor(stop.color);
  const entry: StopColor = {
    color: stop.color,
    rgb,
    canonical: rgb ? rgbToHex(rgb) : FALLBACK_COLOR,
    darkText: rgb !== null && (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255 > 0.62,
  };
  parsedStops.set(stop, entry);
  return entry;
}

function rgbToHex(rgb: Rgb): string {
  const r = rgb.r.toString(16).padStart(2, "0");
  const g = rgb.g.toString(16).padStart(2, "0");
  const b = rgb.b.toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: unknown): Rgb | null {
  if (typeof hex !== "string" || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  const digits = hex.slice(1);
  const expanded = digits.length === 3
    ? digits.split("").map((digit) => digit + digit).join("")
    : digits;
  const value = Number.parseInt(expanded, 16);
  return { r: value >> 16, g: (value >> 8) & 255, b: value & 255 };
}

export function parseColor(color: unknown): Rgb | null {
  if (typeof color !== "string") return null;
  if (color.startsWith("#")) return hexToRgb(color);
  const match = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(color);
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  return r <= 255 && g <= 255 && b <= 255 ? { r, g, b } : null;
}

function canonicalColor(color: unknown): string | null {
  const rgb = parseColor(color);
  return rgb ? rgbToHex(rgb) : null;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}
