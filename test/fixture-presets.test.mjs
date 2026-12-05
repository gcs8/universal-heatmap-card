import { describe, expect, it } from "vitest";
import { inferPresetFromEntity, presetScaleForEntity, resolvePreset } from "../src/presets";
import { buildEntityConfig, classifyMetricGroup } from "../scripts/sync-ha-fixture.mjs";

function sensor(name, deviceClass, unit) {
  return {
    entity_id: "sensor.example",
    state: "24",
    attributes: { friendly_name: name, device_class: deviceClass, unit_of_measurement: unit },
  };
}

describe("fixture groups and card presets", () => {
  it.each([
    ["Battery Voltage", "voltage", "V", "auto", "voltage"],
    ["Battery Current", "current", "A", "auto", "current"],
    ["Battery Temperature", undefined, " °C ", "temperature", "temperature"],
    ["Battery Room Humidity", "humidity", "%", "humidity", "humidity"],
    ["Battery Life", undefined, "%", "battery", "battery"],
    ["Filter Life", undefined, "h", "auto", "auto"],
    ["Filter Load", undefined, "g", "auto", "auto"],
    ["Filter Life", undefined, "", "filter_life", "filter_life"],
    ["Filter Load", undefined, "", "filter_load", "filter_load"],
    ["Humidity Health", "humidity", "%", "humidity", "humidity"],
    ["Humidity Load", "humidity", "%", "humidity", "humidity"],
    ["Filter", undefined, "pages", "auto", "auto"],
    ["Filter", undefined, "parts", "auto", "auto"],
    ["Filter", "atmospheric_pressure", undefined, "filter_dp", "filter_dp"],
    ["DP reading", undefined, "mbar", "filter_dp", "filter_dp"],
    ["Headphone", undefined, "Pa", "auto", "pressure"],
    ["Link", "signal_strength", "%", "signal_quality", "signal_quality"],
    ["Radio", undefined, "dBm", "signal_quality", "signal_quality"],
    ["Noise", "sound_pressure", "dB", "auto", "auto"],
    ["Counter", undefined, "C", "auto", "auto"],
    ["Counter", undefined, "K", "auto", "auto"],
    ["Light Color Temperature", undefined, "K", "auto", "auto"],
    ["Lamp Colour Temp", undefined, "K", "auto", "auto"],
  ])("%s (%s, %s) uses preset %s and fixture group %s", (name, deviceClass, unit, preset, group) => {
    const state = sensor(name, deviceClass, unit);
    expect(inferPresetFromEntity(state)).toBe(preset);
    expect(classifyMetricGroup(state, {})).toBe(group);
  });

  it.each(["Pa", "hPa", "kPa", "MPa", "mbar", "bar", "psi", "inHg", "mmHg", "inH2O"])(
    "recognizes filter pressure in %s",
    (unit) => {
      const state = sensor("Filter", undefined, unit);
      expect(inferPresetFromEntity(state)).toBe("filter_dp");
      expect(classifyMetricGroup(state, {})).toBe("filter_dp");
    },
  );

  it("uses relative red-to-green stops for signal strength", () => {
    const stops = resolvePreset("signal_quality").scale.stops;
    expect(stops[0]).toMatchObject({ value: 0, color: "#c44536" });
    expect(stops.at(-1)).toMatchObject({ value: 1, color: "#5aa469" });
  });

  it("uses recorder metadata when state attributes are missing", () => {
    expect(classifyMetricGroup(sensor("Battery Voltage"), {
      unit_class: "voltage", display_unit_of_measurement: "V",
    })).toBe("voltage");
  });
});

describe("temperature comfort bands", () => {
  it.each([
    [" °C ", undefined, [13, 20, 24.5, 29.5], "°"],
    ["℃", undefined, [13, 20, 24.5, 29.5], "°"],
    [" c ", "temperature", [13, 20, 24.5, 29.5], "°"],
    ["℉", undefined, [55, 68, 76, 85], "°"],
    [" °F ", undefined, [55, 68, 76, 85], "°"],
    [" k ", "temperature", [286.15, 293.15, 297.65, 302.65], "K"],
    ["K", undefined, [286.15, 293.15, 297.65, 302.65], "K"],
  ])("uses the same stops for %s (%s) in the card and fixture", (unit, deviceClass, values, suffix) => {
    const state = sensor("Room Temperature", deviceClass, unit);
    expect(inferPresetFromEntity(state)).toBe("temperature");
    expect(classifyMetricGroup(state, {})).toBe("temperature");
    const scale = presetScaleForEntity(resolvePreset("temperature"), state);
    expect(scale.stops.map((stop) => stop.value)).toEqual(values);
    expect(scale.unit).toBe(suffix);
    const entity = buildEntityConfig(state, { scale: { preset: "temperature" } });
    expect(entity.scale.stops).toEqual(scale.stops);
    if (suffix === "K") expect(entity.scale.unit).toBe("K");
  });
});
