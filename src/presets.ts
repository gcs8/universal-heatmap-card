import type {
  BucketConfig,
  ColorStop,
  HassEntity,
  RangeConfig,
  ScaleConfig,
} from "./types";

export interface HeatmapPreset {
  id: string;
  label: string;
  range: RangeConfig;
  bucket: Required<BucketConfig>;
  scale: ScaleConfig;
  highIsBad?: boolean;
}

const comfortStops: ColorStop[] = [
  { value: 55, color: "#315f9d", label: "Cool" },
  { value: 68, color: "#58a4b0", label: "Comfort" },
  { value: 76, color: "#f2c14e", label: "Warm" },
  { value: 85, color: "#d94841", label: "Hot" },
];

// The same comfort bands in Celsius (55/68/76/85 °F converted and rounded to
// the nearest half degree). A °C sensor scored against the Fahrenheit stops
// sits entirely below the first one and renders as a single color.
const comfortStopsCelsius: ColorStop[] = [
  { value: 13, color: "#315f9d", label: "Cool" },
  { value: 20, color: "#58a4b0", label: "Comfort" },
  { value: 24.5, color: "#f2c14e", label: "Warm" },
  { value: 29.5, color: "#d94841", label: "Hot" },
];

const comfortStopsKelvin = comfortStopsCelsius.map((stop) => ({
  ...stop,
  value: stop.value + 273.15,
}));

const thresholdStops: ColorStop[] = [
  { value: 0, color: "#2f6f9f" },
  { value: 50, color: "#5aa469" },
  { value: 75, color: "#f2c14e" },
  { value: 100, color: "#c44536" },
];

const relativeThresholdStops: ColorStop[] = [
  { value: 0, color: "#2f6f9f" },
  { value: 0.5, color: "#5aa469" },
  { value: 0.75, color: "#f2c14e" },
  { value: 1, color: "#c44536" },
];

const healthStops: ColorStop[] = [
  { value: 0, color: "#c44536", label: "Low" },
  { value: 35, color: "#f2c14e", label: "Watch" },
  { value: 70, color: "#5aa469", label: "Good" },
  { value: 100, color: "#2f6f9f", label: "Full" },
];

export const PRESETS: Record<string, HeatmapPreset> = {
  auto: {
    id: "auto",
    label: "Auto",
    range: { days: 30 },
    bucket: { interval: "day", value: "mean" },
    scale: {
      preset: "auto",
      stops: [
        { value: 0, color: "#3a6ea5" },
        { value: 0.5, color: "#6fbf73" },
        { value: 1, color: "#f6c85f" },
      ],
    },
  },
  temperature: {
    id: "temperature",
    label: "Temperature",
    range: { days: 30 },
    bucket: { interval: "day", value: "mean" },
    scale: { preset: "temperature", unit: "°", stops: comfortStops },
  },
  humidity: {
    id: "humidity",
    label: "Humidity",
    range: { days: 30 },
    bucket: { interval: "day", value: "mean" },
    scale: {
      preset: "humidity",
      min: 0,
      max: 100,
      unit: "%",
      stops: thresholdStops,
    },
  },
  power: {
    id: "power",
    label: "Power",
    range: { days: 14 },
    bucket: { interval: "hour", value: "mean" },
    scale: { preset: "power", stops: relativeThresholdStops },
    highIsBad: true,
  },
  energy_delta: {
    id: "energy_delta",
    label: "Energy Delta",
    range: { days: 30 },
    bucket: { interval: "day", value: "change" },
    scale: { preset: "energy_delta", stops: relativeThresholdStops },
  },
  percent_health: {
    id: "percent_health",
    label: "Percent Health",
    range: { days: 90 },
    bucket: { interval: "day", value: "min" },
    scale: {
      preset: "percent_health",
      min: 0,
      max: 100,
      unit: "%",
      stops: healthStops,
    },
  },
  percent_utilization: {
    id: "percent_utilization",
    label: "Percent Utilization",
    range: { days: 30 },
    bucket: { interval: "day", value: "mean" },
    scale: {
      preset: "percent_utilization",
      min: 0,
      max: 100,
      unit: "%",
      stops: thresholdStops,
    },
    highIsBad: true,
  },
  filter_life: {
    id: "filter_life",
    label: "Filter Life",
    range: { days: 90 },
    bucket: { interval: "day", value: "min" },
    scale: {
      preset: "filter_life",
      min: 0,
      max: 100,
      unit: "%",
      stops: healthStops,
    },
  },
  filter_load: {
    id: "filter_load",
    label: "Filter Load",
    range: { days: 90 },
    bucket: { interval: "day", value: "max" },
    scale: {
      preset: "filter_load",
      min: 0,
      max: 100,
      unit: "%",
      stops: thresholdStops,
    },
    highIsBad: true,
  },
  filter_dp: {
    id: "filter_dp",
    label: "Filter Differential Pressure",
    range: { days: 30 },
    bucket: { interval: "hour", value: "max" },
    scale: { preset: "filter_dp", stops: relativeThresholdStops },
    highIsBad: true,
  },
  binary_runtime: {
    id: "binary_runtime",
    label: "Binary Runtime",
    range: { days: 14 },
    bucket: { interval: "hour", value: "percent_on" },
    scale: {
      preset: "binary_runtime",
      min: 0,
      max: 100,
      unit: "%",
      stops: thresholdStops,
    },
  },
  battery: {
    id: "battery",
    label: "Battery",
    range: { days: 90 },
    bucket: { interval: "day", value: "min" },
    scale: {
      preset: "battery",
      min: 0,
      max: 100,
      unit: "%",
      stops: healthStops,
    },
  },
  signal_quality: {
    id: "signal_quality",
    label: "Signal Quality",
    range: { days: 30 },
    bucket: { interval: "day", value: "min" },
    scale: {
      preset: "signal_quality",
      stops: [
        { value: 0, color: "#c44536" },
        { value: 0.5, color: "#f2c14e" },
        { value: 1, color: "#5aa469" },
      ],
    },
  },
};

export function resolvePreset(id: string | undefined): HeatmapPreset {
  if (typeof id !== "string" || !Object.hasOwn(PRESETS, id)) {
    return PRESETS.auto!;
  }
  return PRESETS[id]!;
}

// Compatibility normalization expands the single-character ℃ and ℉ unit symbols.
export function normalizeUnit(value: unknown): string {
  return String(value ?? "").trim().normalize("NFKC").toLowerCase();
}

export function presetScaleForEntity(preset: HeatmapPreset, stateObj?: HassEntity): ScaleConfig {
  if (preset.id !== "temperature") {
    return preset.scale;
  }
  const unit = normalizeUnit(stateObj?.attributes.unit_of_measurement);
  if (unit === "k") {
    return { ...preset.scale, stops: comfortStopsKelvin, unit: "K" };
  }
  const deviceClass = String(stateObj?.attributes.device_class ?? "").toLowerCase();
  if (unit === "°c" || (unit === "c" && deviceClass === "temperature")) {
    return { ...preset.scale, stops: comfortStopsCelsius };
  }
  return preset.scale;
}

const pressureUnits = new Set(["pa", "hpa", "kpa", "mpa", "mbar", "bar", "psi", "inhg", "mmhg", "inh2o"]);

export function isPressureMetric(deviceClass: string, unit: string): boolean {
  return deviceClass === "pressure" || deviceClass === "atmospheric_pressure" || pressureUnits.has(unit);
}

export function inferPresetFromEntity(stateObj?: HassEntity): string {
  if (!stateObj) {
    return "auto";
  }

  const entityId = stateObj.entity_id;
  const domain = entityId.split(".")[0] ?? "";
  const deviceClass = String(stateObj.attributes.device_class ?? "").toLowerCase();
  const unit = normalizeUnit(stateObj.attributes.unit_of_measurement);
  const name = String(stateObj.attributes.friendly_name ?? entityId).toLowerCase();

  if (domain === "binary_sensor") {
    return "binary_runtime";
  }
  const normalizedName = `${name} ${entityId}`.replaceAll("_", " ");
  const kelvinTemperature =
    unit === "k" &&
    !deviceClass &&
    /\btemp(?:erature)?\b/i.test(normalizedName) &&
    !/colou?r/i.test(normalizedName);
  if (deviceClass === "temperature" || unit === "°f" || unit === "°c" || kelvinTemperature) {
    return "temperature";
  }
  if (deviceClass === "humidity") {
    return "humidity";
  }
  if (deviceClass === "signal_strength") {
    return "signal_quality";
  }
  if (unit === "%") {
    // Percent battery sensors without a device_class must resolve here, but
    // a battery name must not override an explicit conflicting device_class.
    if (deviceClass === "battery" || (!deviceClass && name.includes("battery"))) {
      return "battery";
    }
    if (name.includes("life") || name.includes("health")) {
      return "percent_health";
    }
    if (name.includes("load") || name.includes("utilization")) {
      return "percent_utilization";
    }
    return "humidity";
  }
  if (deviceClass === "power" || unit === "w" || unit === "kw") {
    return "power";
  }
  if (deviceClass === "energy" || unit === "wh" || unit === "kwh") {
    return "energy_delta";
  }
  // A name match alone is not enough past this point: "Battery Voltage" and
  // "Battery Current" measure volts and amps, and the battery preset would
  // pin them to a 0-100 % scale.
  if (deviceClass === "battery") {
    return "battery";
  }
  if (isPressureMetric(deviceClass, unit)) {
    const differential = name.includes("filter") || name.includes("static") ||
      name.includes("differential") || /\bdp\b/.test(name);
    return differential ? "filter_dp" : "auto";
  }
  if (!unit && name.includes("filter") && name.includes("life")) {
    return "filter_life";
  }
  if (!unit && name.includes("filter") && name.includes("load")) {
    return "filter_load";
  }
  if (deviceClass !== "sound_pressure" && (unit === "dbm" || unit === "lqi" || unit === "db")) {
    return "signal_quality";
  }

  return "auto";
}
