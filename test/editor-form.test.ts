import type { HeatmapCardConfig, HeatmapEntityConfig } from "../src/types";
import { PRESETS } from "../src/presets";
import { normalizeConfig } from "../src/config";
import { describe, expect, it } from "vitest";
import {
  buildEditorFormConfig,
  editorEntityIds,
  editorFormData,
  mergeEditorForm,
  mergeEditorEntities,
  updateEditorEntityName,
} from "../src/editor-form";

describe("editor form", () => {
  it("uses a multi-entity selector instead of disabling the visual editor", () => {
    const form = buildEditorFormConfig();
    const entitiesField = form.schema.find((field) => field.name === "entities");

    expect(entitiesField).toMatchObject({
      name: "entities",
      required: true,
      selector: {
        entity: {
          domain: "sensor",
          multiple: true,
          reorder: true,
        },
      },
    });
    expect("assertConfig" in form).toBe(false);
  });

  it("maps string and object entity config to editor ids", () => {
    expect(
      editorEntityIds({
        entities: [
          "sensor.one",
          { entity: "sensor.two", name: "Two" },
        ],
      }),
    ).toEqual(["sensor.one", "sensor.two"]);

    expect(editorEntityIds({ entity: "sensor.single" })).toEqual(["sensor.single"]);
  });

  it("exposes rolling versus fixed day range alignment", () => {
    const form = buildEditorFormConfig();
    const rangeField = form.schema.find((field) => field.name === "range");
    const rangeSchema = rangeField?.schema as Array<Record<string, unknown>>;
    const alignField = rangeSchema.find((field) => field.name === "align");

    expect(alignField).toMatchObject({
      name: "align",
      selector: {
        select: {
          options: [
            { value: "day", label: "Fixed days, 00:00-23:59" },
            { value: "rolling", label: "Rolling window" },
          ],
        },
      },
    });
  });

  it("offers implemented bucket values and scale presets", () => {
    const form = buildEditorFormConfig();
    function options(section: string, name: string): string[] {
      const fields = form.schema.find(field => field.name === section)?.schema as
        Array<{ name: string; selector: { select: { options: string[] } } }>;
      return fields.find(field => field.name === name)!.selector.select.options;
    }
    expect(options("bucket", "value")).toEqual([
      "mean", "min", "max", "last", "state", "sum", "delta", "change", "count",
    ]);
    expect(options("scale", "preset")).toContain("energy_delta");
    expect(options("scale", "preset")).not.toContain("binary_runtime");
  });

  it("labels scale fields and explains auto-range controls", () => {
    const form = buildEditorFormConfig();

    expect(form.computeLabel({ name: "preset" })).toBe("Scale preset");
    expect(form.computeLabel({ name: "min" })).toBe("Minimum value");
    expect(form.computeLabel({ name: "max" })).toBe("Maximum value");
    expect(form.computeLabel({ name: "unit" })).toBe("Display unit");
    expect(form.computeLabel({ name: "sensitivity" })).toBe("Scale tuning");
    expect(form.computeLabel({ name: "outlier_clip" })).toBe("Outlier clip");
    expect(form.computeHelper({ name: "min" })).toContain("auto-range");
    expect(form.computeHelper({ name: "sensitivity" })).toContain("exaggerate");
  });

  it("exposes an opt-in tile value toggle", () => {
    const form = buildEditorFormConfig();
    const tilesField = form.schema.find((field) => field.name === "tiles");
    const tilesSchema = tilesField?.schema as Array<Record<string, unknown>>;

    expect(tilesField).toMatchObject({
      type: "expandable",
      name: "tiles",
      title: "Tiles",
    });
    expect(tilesSchema.find((field) => field.name === "show_values")).toMatchObject({
      name: "show_values",
      selector: { boolean: {} },
    });
    expect(tilesSchema.find((field) => field.name === "show_value_toggle")).toMatchObject({
      name: "show_value_toggle",
      selector: { boolean: {} },
    });
    expect(form.computeLabel({ name: "show_values" })).toBe("Show values in cells");
    expect(form.computeLabel({ name: "show_value_toggle" })).toBe("Show value toggle on card");
    expect(form.computeHelper({ name: "show_values" })).toContain("inside each tile");
    expect(form.computeHelper({ name: "show_value_toggle" })).toContain("123 button");
  });

  it("preserves object entity options when the visual editor changes selected ids", () => {
    expect(
      mergeEditorEntities(
        {
          entities: [
            "sensor.one",
            { entity: "sensor.two", name: "Two", scale: { preset: "temperature" } },
          ],
        },
        ["sensor.two", "sensor.three"],
      ),
    ).toEqual([
      { entity: "sensor.two", name: "Two", scale: { preset: "temperature" } },
      "sensor.three",
    ]);
  });

  it("updates visual-editor entity aliases without dropping per-entity options", () => {
    const config = updateEditorEntityName(
      {
        entity: "sensor.legacy",
        entities: [
          "sensor.one",
          { entity: "sensor.two", name: "Two", scale: { preset: "humidity" } },
        ],
      },
      1,
      "Bedroom",
    );

    expect(config.entity).toBeUndefined();
    expect(config.entities).toEqual([
      "sensor.one",
      { entity: "sensor.two", name: "Bedroom", scale: { preset: "humidity" } },
    ]);
  });

  it("clears visual-editor entity aliases back to Home Assistant names", () => {
    const config = updateEditorEntityName(
      { entities: [{ entity: "sensor.one", name: "One" }] },
      0,
      " ",
    );

    expect(config.entities).toEqual(["sensor.one"]);
  });
});

it.each(["toString", "constructor", "__proto__"])("looks up only defined form labels and helpers for %s", (name) => {
  const form = buildEditorFormConfig();
  expect(form.computeLabel({ name })).toBeUndefined();
  expect(form.computeHelper({ name })).toBeUndefined();
});

describe("visual editor round trips", () => {
  it("clears omitted form fields and keeps YAML settings in each expandable section", () => {
    const stops = [{ value: 0, color: "#abcdef" }];
    const config = {
      title: "Old", debug: true, entity: "sensor.one", type: "custom:universal-heatmap-card",
      scale: { stops, min: 1, invert: true, ignore_zero: true, outlier_clip: [1, 95] },
      range: { start: "2025-01-01", end: "2025-02-01", days: 2 },
      data: { raw_history_hours: 48, prefetch: true },
      bucket: { interval: "hour", extra: "bucket option" },
      tiles: { show_values: true, extra: "tile option" },
      legend: { show: false },
    } satisfies HeatmapCardConfig & {
      bucket: { extra: string };
      tiles: { extra: string };
    };
    const next = mergeEditorForm(config, {
      entities: ["sensor.one"], range: { align: "rolling" }, scale: { max: 8 },
      data: { provider: "history" }, bucket: { value: "max" }, tiles: { show_values: false },
    }, buildEditorFormConfig());
    expect(next).toEqual({
      type: config.type, entities: ["sensor.one"], legend: { show: false },
      range: { start: "2025-01-01", end: "2025-02-01", align: "rolling" },
      scale: { stops, invert: true, ignore_zero: true, max: 8, outlier_clip: [1, 95] },
      data: { raw_history_hours: 48, prefetch: true, provider: "history" },
      bucket: { extra: "bucket option", value: "max" },
      tiles: { extra: "tile option", show_values: false },
    });
    expect(config.title).toBe("Old");
  });

  it.each(["", "   "])("omits a blank title in YAML and visual edits (%j)", (title) => {
    const config = { entity: "sensor.one", title };
    expect(normalizeConfig(config).title).toBeUndefined();
    expect(mergeEditorForm(config, { title }, buildEditorFormConfig())).not.toHaveProperty("title");
  });

  it("keeps tuple clipping out of the number input and accepts a scalar replacement", () => {
    const config: HeatmapCardConfig = { entity: "sensor.one", scale: { outlier_clip: [2, 98] } };
    const data = editorFormData(config);
    expect(data.scale).not.toHaveProperty("outlier_clip");
    expect(mergeEditorForm(config, { ...data, scale: { outlier_clip: 0 } }, buildEditorFormConfig()).scale)
      .toEqual({ outlier_clip: 0 });
    expect(mergeEditorForm({ ...config, scale: { outlier_clip: 4 } }, data, buildEditorFormConfig()).scale)
      .toBeUndefined();
  });

  it("matches repeated IDs in order and edits only the chosen alias", () => {
    const first = { entity: "sensor.a", name: "First", scale: { stops: [{ value: 0, color: "#abcdef" }] } };
    const second = { entity: "sensor.a", name: "Second", scale: { min: 3 } };
    const config = { entities: [first, "sensor.b", second] };
    const merged = mergeEditorEntities(config, ["sensor.b", "sensor.a", "sensor.a", "sensor.a"]);
    expect(merged).toEqual(["sensor.b", first, second, "sensor.a"]);
    expect((merged[1] as HeatmapEntityConfig).scale?.stops?.[0]).not.toBe(first.scale.stops[0]);
    expect(updateEditorEntityName(config, 2, "New").entities)
      .toEqual([first, "sensor.b", { ...second, name: "New" }]);
  });

  it("uses the supported runtime preset list and explains the cell limit", () => {
    const form = buildEditorFormConfig();
    const scale = form.schema.find((field) => field.name === "scale");
    const bucket = form.schema.find((field) => field.name === "bucket");
    const bucketValueOptions = new Set(
      (bucket?.schema?.find((field) => field.name === "value")?.selector as { select: { options: string[] } }).select.options,
    );
    const expectedPresets = Object.values(PRESETS)
      .filter((preset) => bucketValueOptions.has(preset.bucket.value))
      .map((preset) => preset.id);
    expect(scale?.schema).toContainEqual({ name: "preset", selector: { select: { options: expectedPresets } } });
    expect(form.computeHelper({ name: "max_cells" })).toMatch(/cells/i);
  });
});
