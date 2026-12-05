import { HISTORY_BUCKET_VALUES } from "./data/buckets";
import { PRESETS } from "./presets";
import { BUCKET_INTERVALS, type HeatmapCardConfig, type HeatmapEntityConfig } from "./types";

interface EditorSelector extends Record<string, unknown> {
  name: string;
  selector: Record<string, unknown>;
  required?: boolean;
  schema?: undefined;
}

interface EditorSection {
  type: "expandable";
  title: string;
  name: "range" | "bucket" | "scale" | "data" | "tiles";
  schema: EditorSelector[];
}

type EditorField = EditorSelector | EditorSection;

export interface EditorFormConfig extends Record<string, unknown> {
  schema: EditorField[];
  computeLabel: (schema: { name?: string }) => string | undefined;
  computeHelper: (schema: { name?: string }) => string | undefined;
}

export function buildEditorFormConfig(): EditorFormConfig {
  const rangeAlignments = [
    { value: "day", label: "Fixed days, 00:00-23:59" },
    { value: "rolling", label: "Rolling window" },
  ];
  const supportedBucketValues = new Set<string>(HISTORY_BUCKET_VALUES);
  const scalePresets = Object.values(PRESETS)
    .filter((preset) => supportedBucketValues.has(preset.bucket.value))
    .map((preset) => preset.id);

  return {
    schema: [
      { name: "title", selector: { text: {} } },
      {
        name: "entities",
        required: true,
        selector: {
          entity: {
            domain: "sensor",
            multiple: true,
            reorder: true,
          },
        },
      },
      { name: "debug", selector: { boolean: {} } },
      {
        type: "expandable",
        name: "range",
        title: "Range",
        schema: [
          { name: "hours", selector: { number: { min: 1, max: 720, mode: "box" } } },
          { name: "days", selector: { number: { min: 1, max: 365, mode: "box" } } },
          { name: "align", selector: { select: { options: rangeAlignments } } },
        ],
      },
      {
        type: "expandable",
        name: "bucket",
        title: "Bucket",
        schema: [
          { name: "interval", selector: { select: { options: [...BUCKET_INTERVALS] } } },
          { name: "value", selector: { select: { options: [...HISTORY_BUCKET_VALUES] } } },
        ],
      },
      {
        type: "expandable",
        name: "scale",
        title: "Scale",
        schema: [
          { name: "preset", selector: { select: { options: scalePresets } } },
          { name: "min", selector: { number: { mode: "box" } } },
          { name: "max", selector: { number: { mode: "box" } } },
          { name: "unit", selector: { text: {} } },
          {
            name: "sensitivity",
            selector: { number: { min: 0.2, max: 4, step: 0.1, mode: "slider" } },
          },
          {
            name: "outlier_clip",
            selector: { number: { min: 0, max: 20, step: 0.5, mode: "box" } },
          },
        ],
      },
      {
        type: "expandable",
        name: "tiles",
        title: "Tiles",
        schema: [
          { name: "show_values", selector: { boolean: {} } },
          { name: "show_value_toggle", selector: { boolean: {} } },
        ],
      },
      {
        type: "expandable",
        name: "data",
        title: "Data",
        schema: [
          { name: "provider", selector: { select: { options: ["auto", "statistics", "history"] } } },
          { name: "refresh_interval", selector: { number: { min: 0, max: 86400, mode: "box" } } },
          { name: "defer_until_visible", selector: { boolean: {} } },
          { name: "max_concurrent_requests", selector: { number: { min: 1, max: 8, mode: "box" } } },
          { name: "max_cells", selector: { number: { min: 1, max: 50000, mode: "box" } } },
        ],
      },
    ],
    computeLabel: (schema: { name?: string }) => {
      const labels: Record<string, string> = {
        title: "Title",
        entities: "Entities",
        debug: "Debug logging",
        hours: "Hours",
        days: "Days",
        refresh_interval: "Refresh interval",
        defer_until_visible: "Load when visible",
        max_concurrent_requests: "Concurrent recorder requests",
        max_cells: "Maximum cells",
        interval: "Interval",
        value: "Value",
        provider: "Provider",
        preset: "Scale preset",
        min: "Minimum value",
        max: "Maximum value",
        unit: "Display unit",
        sensitivity: "Scale tuning",
        outlier_clip: "Outlier clip",
        show_values: "Show values in cells",
        show_value_toggle: "Show value toggle on card",
        align: "Alignment",
      };
      return schema.name && Object.hasOwn(labels, schema.name) ? labels[schema.name] : undefined;
    },
    computeHelper: (schema: { name?: string }) => {
      const helpers: Record<string, string> = {
        entities: "Choose one or more numeric sensor entities. Existing YAML names and per-entity options are preserved for unchanged entities.",
        debug: "Writes cache and timing details to the browser console. Leave off unless diagnosing.",
        title: "Optional card title. Leave blank to use the active entity name.",
        hours: "Optional rolling or fixed-hour window. Usually leave empty when using days.",
        days: "Number of days to show. Hourly fixed-day heatmaps use full local days.",
        align: "Fixed days align to local midnight and render stable 00:00-23:59 columns. Rolling ends at the current time.",
        interval: "Bucket width for the heatmap cells.",
        value: "Recorder statistic or history value to aggregate into each bucket.",
        provider: "Auto prefers recorder statistics and falls back to capped raw history when needed.",
        preset: "Unit-aware color and bucket defaults. Auto infers from device class, unit, and entity name.",
        min: "Optional fixed lower scale bound. Leave empty to auto-range from observed bucket values.",
        max: "Optional fixed upper scale bound. Leave empty to auto-range from observed bucket values.",
        unit: "Optional label suffix for summary and legend values.",
        show_values: "Draw compact bucket values inside each tile. Off by default; works best when the card has enough width for larger cells.",
        show_value_toggle: "Adds a compact 123 button beside the current value chip so values can be toggled without opening edit mode.",
        refresh_interval: "Minimum seconds between recorder refreshes during Home Assistant updates. Set to 0 to cache until the card config changes.",
        defer_until_visible: "Keeps off-screen cards from asking recorder for history until they scroll near the viewport.",
        max_concurrent_requests: "Shared browser-side limit for recorder/history requests from this card type. Default is 2.",
        max_cells: "Maximum number of heatmap cells to load for the selected range.",
        sensitivity: "Higher values exaggerate close differences; lower values soften peaky data.",
        outlier_clip: "Percentile trim for auto-range scaling. Leave empty for full observed range.",
      };
      return schema.name && Object.hasOwn(helpers, schema.name) ? helpers[schema.name] : undefined;
    },
  };
}

export function editorEntityIds(config: HeatmapCardConfig): string[] {
  return editorEntityEntries(config)
    .map((entry) => (typeof entry === "string" ? entry : entry.entity))
    .filter((entity): entity is string => typeof entity === "string" && entity.length > 0);
}

export function editorEntityEntries(config: HeatmapCardConfig): Array<string | HeatmapEntityConfig> {
  if (config.entities?.length) return config.entities;
  return config.entity ? [config.entity] : [];
}

export function editorFormData(config: HeatmapCardConfig): Record<string, unknown> {
  const { entity: _entity, ...data } = config;
  if (Array.isArray(data.scale?.outlier_clip)) {
    data.scale = { ...data.scale };
    delete data.scale.outlier_clip;
  }
  return { ...data, entities: editorEntityIds(config) };
}

export function mergeEditorForm(
  config: HeatmapCardConfig,
  value: Record<string, unknown>,
  form: EditorFormConfig,
): HeatmapCardConfig {
  const { entity: _entity, title: _title, debug: _debug, ...rest } = config;
  const selection = value.entities;
  let ids = editorEntityIds(config);
  if (Array.isArray(selection)) {
    ids = selection.filter((id): id is string => typeof id === "string" && id.length > 0);
  } else if (typeof selection === "string" && selection) {
    ids = [selection];
  }
  const next: HeatmapCardConfig = { ...rest, entities: mergeEditorEntities(config, ids) };
  if (typeof value.title === "string" && value.title.trim()) next.title = value.title;
  if (typeof value.debug === "boolean") next.debug = value.debug;

  // ha-form emits a full snapshot. Missing selectors were cleared, while
  // keys outside the schema belong to YAML, even inside an empty section.
  for (const field of form.schema) {
    if (!field.schema) continue;
    const key = field.name;
    const section: Record<string, unknown> = { ...config[key] };
    const inputs = value[key] as Record<string, unknown> | undefined;
    for (const { name } of field.schema) {
      const input = inputs?.[name];
      if (name === "outlier_clip" && Array.isArray(section[name]) && typeof input !== "number") {
        continue;
      }
      if (input == null) {
        delete section[name];
      } else {
        section[name] = input;
      }
    }
    if (Object.keys(section).length) {
      next[key] = section;
    } else {
      delete next[key];
    }
  }
  return next;
}

export function mergeEditorEntities(
  config: HeatmapCardConfig,
  selectedEntities: string[],
): Array<string | HeatmapEntityConfig> {
  const existing = new Map<string, Array<string | HeatmapEntityConfig>>();
  for (const entry of editorEntityEntries(config)) {
    const entity = typeof entry === "string" ? entry : entry.entity;
    const occurrences = existing.get(entity) ?? [];
    occurrences.push(entry);
    existing.set(entity, occurrences);
  }
  return selectedEntities.map((id) => structuredClone(existing.get(id)?.shift() ?? id));
}

export function updateEditorEntityName(
  config: HeatmapCardConfig,
  entityIndex: number,
  name: string,
): HeatmapCardConfig {
  const alias = name.trim();
  const entities = structuredClone(editorEntityEntries(config)).map((entry, index) => {
    if (index !== entityIndex) {
      return entry;
    }

    const entity = typeof entry === "string" ? entry : entry.entity;
    const next: HeatmapEntityConfig = typeof entry === "string" ? { entity } : entry;
    if (alias) {
      next.name = alias;
    } else {
      delete next.name;
    }

    return Object.keys(next).length === 1 ? entity : next;
  });

  const nextConfig: HeatmapCardConfig = {
    ...config,
    entities,
  };
  delete nextConfig.entity;
  return nextConfig;
}
