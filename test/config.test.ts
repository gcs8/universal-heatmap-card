import { restoreTimeZone } from "./helpers/tz";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calculateRange, estimateCellCount, normalizeConfig } from "../src/config";
import { resolvePreset } from "../src/presets";
import type { HomeAssistant, ScaleConfig } from "../src/types";

const hass: HomeAssistant = {
  states: {
    "sensor.room_temperature": {
      entity_id: "sensor.room_temperature",
      state: "72.1",
      attributes: {
        friendly_name: "Room Temperature",
        device_class: "temperature",
        unit_of_measurement: "°F",
      },
    },
    "sensor.example_power": {
      entity_id: "sensor.example_power",
      state: "3908",
      attributes: {
        friendly_name: "Example Power",
        device_class: "power",
        state_class: "measurement",
        unit_of_measurement: "W",
      },
    },
  },
  callWS: async <T>() => ({}) as T,
};

describe("normalizeConfig", () => {
  it("normalizes a single entity and infers metadata", () => {
    const config = normalizeConfig({ entity: "sensor.room_temperature" }, hass);

    expect(config.entities).toHaveLength(1);
    expect(config.entities[0]?.name).toBe("Room Temperature");
    expect(config.bucket.interval).toBe("day");
    expect(config.bucket.value).toBe("mean");
    expect(config.scale.preset).toBe("temperature");
  });

  it("uses Home Assistant's entity name formatter when no explicit name is configured", () => {
    const config = normalizeConfig(
      { entity: "sensor.room_temperature" },
      {
        ...hass,
        formatEntityName: (stateObj) => `Formatted ${stateObj.entity_id}`,
      },
    );

    expect(config.entities[0]?.name).toBe("Formatted sensor.room_temperature");
  });

  it("keeps explicit entity names ahead of Home Assistant's entity name formatter", () => {
    const config = normalizeConfig(
      { entities: [{ entity: "sensor.room_temperature", name: "Pinned Name" }] },
      {
        ...hass,
        formatEntityName: () => "Formatted Name",
      },
    );

    expect(config.entities[0]?.name).toBe("Pinned Name");
  });

  it("uses entities over entity when both are supplied", () => {
    const config = normalizeConfig({
      entity: "sensor.one",
      entities: ["sensor.two", { entity: "sensor.three", name: "Three" }],
    });

    expect(config.entities.map((entity) => entity.entity)).toEqual([
      "sensor.two",
      "sensor.three",
    ]);
  });

  it("keeps the explanatory axis key opt-in", () => {
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      axes: { show_key: true },
    });

    expect(config.axes.show).toBe(true);
    expect(config.axes.x_labels).toBe(true);
    expect(config.axes.y_labels).toBe(true);
    expect(config.axes.show_key).toBe(true);
    expect(normalizeConfig({ entity: "sensor.room_temperature" }).axes.show_key).toBe(false);
  });

  it("keeps tile value labels opt-in", () => {
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      tiles: { show_values: true, show_value_toggle: true },
    });

    expect(config.tiles.show_values).toBe(true);
    expect(config.tiles.show_value_toggle).toBe(true);
    expect(normalizeConfig({ entity: "sensor.room_temperature" }).tiles.show_values).toBe(false);
    expect(normalizeConfig({ entity: "sensor.room_temperature" }).tiles.show_value_toggle).toBe(false);
  });

  it("defaults recorder refresh caching and accepts explicit refresh intervals", () => {
    const defaultConfig = normalizeConfig({ entity: "sensor.room_temperature" });
    const customConfig = normalizeConfig({
      entity: "sensor.room_temperature",
      data: { refresh_interval: 30 },
    });
    const disabledRefreshConfig = normalizeConfig({
      entity: "sensor.room_temperature",
      data: { refresh_interval: -1 },
    });

    expect(defaultConfig.data.refresh_interval).toBe(300);
    expect(customConfig.data.refresh_interval).toBe(30);
    expect(disabledRefreshConfig.data.refresh_interval).toBe(0);
  });

  it("defaults live loading to lazy and globally throttled", () => {
    const defaultConfig = normalizeConfig({ entity: "sensor.room_temperature" });
    const customConfig = normalizeConfig({
      entity: "sensor.room_temperature",
      data: {
        defer_until_visible: false,
        max_concurrent_requests: 99,
      },
    });

    expect(defaultConfig.data.defer_until_visible).toBe(true);
    expect(defaultConfig.data.max_concurrent_requests).toBe(2);
    expect(customConfig.data.defer_until_visible).toBe(false);
    expect(customConfig.data.max_concurrent_requests).toBe(8);
  });

  it("defaults grid bounding to auto and accepts explicit opt-out", () => {
    const defaultConfig = normalizeConfig({ entity: "sensor.room_temperature" });
    const unboundedConfig = normalizeConfig({
      entity: "sensor.room_temperature",
      layout: { bound_to_grid: false },
    });

    expect(defaultConfig.layout.bound_to_grid).toBe("auto");
    expect(unboundedConfig.layout.bound_to_grid).toBe(false);
  });

  it("defaults to fixed day ranges and accepts rolling windows", () => {
    const defaultConfig = normalizeConfig({ entity: "sensor.room_temperature" });
    const rollingConfig = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { days: 14, align: "rolling" },
    });

    expect(defaultConfig.range.align).toBe("day");
    expect(rollingConfig.range.align).toBe("rolling");
  });

  it("keeps debug logging disabled unless explicitly enabled", () => {
    expect(normalizeConfig({ entity: "sensor.room_temperature" }).debug).toBe(false);
    expect(normalizeConfig({ entity: "sensor.room_temperature", debug: true }).debug).toBe(true);
  });

  it("prefers button tabs for modest multi-entity cards", () => {
    const compact = normalizeConfig({
      entities: [
        "sensor.one",
        "sensor.two",
        "sensor.three",
        "sensor.four",
        "sensor.five",
      ],
    });
    const crowded = normalizeConfig({
      entities: [
        "sensor.one",
        "sensor.two",
        "sensor.three",
        "sensor.four",
        "sensor.five",
        "sensor.six",
        "sensor.seven",
        "sensor.eight",
        "sensor.nine",
      ],
    });

    expect(compact.navigation.mode).toBe("tabs");
    expect(crowded.navigation.mode).toBe("dropdown");
  });

  it("does not pin open-ended power scales to zero by preset", () => {
    const config = normalizeConfig({ entity: "sensor.example_power" }, hass);

    expect(config.scale.preset).toBe("power");
    expect(config.scale.min).toBeUndefined();
    expect(config.scale.max).toBeUndefined();
  });

  it("resolves a per-entity scale preset into stops, unit and bounds", () => {
    const config = normalizeConfig(
      {
        scale: { preset: "temperature" },
        entities: [
          { entity: "sensor.room_temperature" },
          { entity: "sensor.room_humidity", scale: { preset: "humidity" } },
        ],
      },
      hass,
    );

    // card.ts merges the card scale under the active entity's scale.
    const merged = { ...config.scale, ...config.entities[1]?.scale };

    expect(merged.preset).toBe("humidity");
    expect(merged.unit).toBe("%");
    expect(merged.min).toBe(0);
    expect(merged.max).toBe(100);
    expect(merged.stops?.map((stop) => stop.value)).toEqual([0, 50, 75, 100]);
  });

  it("does not leak the card preset's bounds into an entity preset without them", () => {
    const config = normalizeConfig(
      {
        scale: { preset: "humidity" },
        entities: [
          { entity: "sensor.room_humidity" },
          { entity: "sensor.room_temperature", scale: { preset: "temperature" } },
        ],
      },
      hass,
    );

    const merged = { ...config.scale, ...config.entities[1]?.scale };

    expect(merged.preset).toBe("temperature");
    expect(merged.unit).toBe("°");
    expect(merged.min).toBeUndefined();
    expect(merged.max).toBeUndefined();
  });

  it("keeps explicit per-entity scale keys ahead of the entity preset", () => {
    const config = normalizeConfig(
      {
        entities: [
          {
            entity: "sensor.room_humidity",
            scale: { preset: "humidity", max: 80, unit: "rh" },
          },
        ],
      },
      hass,
    );

    expect(config.entities[0]?.scale?.max).toBe(80);
    expect(config.entities[0]?.scale?.unit).toBe("rh");
    expect(config.entities[0]?.scale?.min).toBe(0);
  });

  it("lets the unit decide the preset before a 'battery' name match", () => {
    const states: HomeAssistant["states"] = {
      "sensor.battery_voltage": {
        entity_id: "sensor.battery_voltage",
        state: "12.6",
        attributes: {
          friendly_name: "Battery Voltage",
          device_class: "voltage",
          unit_of_measurement: "V",
        },
      },
      "sensor.phone_battery_level": {
        entity_id: "sensor.phone_battery_level",
        state: "80",
        attributes: {
          friendly_name: "Phone Battery Level",
          unit_of_measurement: "%",
        },
      },
      "sensor.sensor_battery": {
        entity_id: "sensor.sensor_battery",
        state: "80",
        attributes: {
          friendly_name: "Attic Sensor",
          device_class: "battery",
          unit_of_measurement: "%",
        },
      },
    };
    const hassWithBatteries = { ...hass, states };

    const voltage = normalizeConfig({ entity: "sensor.battery_voltage" }, hassWithBatteries);
    const level = normalizeConfig({ entity: "sensor.phone_battery_level" }, hassWithBatteries);
    const classed = normalizeConfig({ entity: "sensor.sensor_battery" }, hassWithBatteries);

    expect(voltage.scale.preset).toBe("auto");
    expect(voltage.scale.unit).toBeUndefined();
    expect(voltage.scale.min).toBeUndefined();
    expect(level.scale.preset).toBe("battery");
    expect(classed.scale.preset).toBe("battery");
  });

  it.each([
    ["humidity", "%", "Battery Room Humidity", "humidity", "mean", 30, [0, 50, 75, 100]],
    ["humidity", undefined, "Battery Room Humidity", "humidity", "mean", 30, [0, 50, 75, 100]],
    ["moisture", "%", "Battery Room Moisture", "humidity", "mean", 30, [0, 50, 75, 100]],
    [undefined, "%", "Phone Battery Level", "battery", "min", 90, [0, 35, 70, 100]],
    ["", "%", "Phone Battery Level", "battery", "min", 90, [0, 35, 70, 100]],
    ["battery", "%", "Attic Sensor", "battery", "min", 90, [0, 35, 70, 100]],
    [undefined, "%", "Filter Health", "percent_health", "min", 90, [0, 35, 70, 100]],
    [undefined, "%", "Filter Load", "percent_utilization", "mean", 30, [0, 50, 75, 100]],
  ])("normalizes %s / %s / %s without a conflicting battery name fallback", (
    deviceClass, unit, name, preset, value, days, stopValues,
  ) => {
    const entity = "sensor.inference_example";
    const config = normalizeConfig({ entity }, {
      ...hass,
      states: {
        [entity]: {
          entity_id: entity,
          state: "80",
          attributes: {
            device_class: deviceClass,
            unit_of_measurement: unit,
            friendly_name: name,
          },
        },
      },
    });

    expect(config.scale.preset).toBe(preset);
    expect(config.bucket).toEqual({ interval: "day", value });
    expect(config.range.days).toBe(days);
    expect(config.scale.unit).toBe("%");
    expect(config.scale.min).toBe(0);
    expect(config.scale.max).toBe(100);
    expect(config.scale.stops?.map((stop) => stop.value)).toEqual(stopValues);
  });

  it("preserves explicit configuration on battery-named humidity entities", () => {
    const entity = "sensor.battery_room_humidity";
    const humidityHass: HomeAssistant = {
      ...hass,
      states: {
        [entity]: {
          entity_id: entity,
          state: "80",
          attributes: {
            device_class: "humidity",
            unit_of_measurement: "%",
            friendly_name: "Battery Room Humidity",
          },
        },
      },
    };
    const stops = [{ value: 0, color: "#000000" }, { value: 80, color: "#ffffff" }];
    const config = normalizeConfig({
      entity,
      scale: { preset: "battery", min: 10, max: 80, unit: "custom", stops },
      bucket: { interval: "hour", value: "max" },
      range: { days: 7 },
    }, humidityHass);

    expect(config.scale).toMatchObject({ preset: "battery", min: 10, max: 80, unit: "custom", stops });
    expect(config.bucket).toEqual({ interval: "hour", value: "max" });
    expect(config.range.days).toBe(7);

    const perEntity = normalizeConfig({
      entities: [{ entity, scale: { preset: "battery", stops, max: 80, unit: "custom" } }],
    }, humidityHass);
    const merged = { ...perEntity.scale, ...perEntity.entities[0]?.scale };
    expect(merged).toMatchObject({ preset: "battery", min: 0, max: 80, unit: "custom", stops });
    expect(perEntity.bucket).toEqual({ interval: "day", value: "mean" });
  });

  it("uses Celsius comfort stops when the temperature entity reports °C", () => {
    const celsius: HomeAssistant = {
      ...hass,
      states: {
        ...hass.states,
        "sensor.outdoor_temperature": {
          entity_id: "sensor.outdoor_temperature",
          state: "21.5",
          attributes: {
            friendly_name: "Outdoor Temperature",
            device_class: "temperature",
            unit_of_measurement: "°C",
          },
        },
      },
    };

    const inferred = normalizeConfig({ entity: "sensor.outdoor_temperature" }, celsius);
    const fahrenheit = normalizeConfig({ entity: "sensor.room_temperature" }, celsius);
    const explicitStops = normalizeConfig(
      {
        entity: "sensor.outdoor_temperature",
        scale: { stops: [{ value: 0, color: "#000000" }, { value: 1, color: "#ffffff" }] },
      },
      celsius,
    );
    const perEntity = normalizeConfig(
      {
        entities: [
          "sensor.example_power",
          { entity: "sensor.outdoor_temperature", scale: { preset: "temperature" } },
        ],
      },
      celsius,
    );

    expect(inferred.scale.preset).toBe("temperature");
    expect(inferred.scale.stops?.map((stop) => stop.value)).toEqual([13, 20, 24.5, 29.5]);
    expect(inferred.scale.stops?.map((stop) => stop.label)).toEqual(["Cool", "Comfort", "Warm", "Hot"]);
    expect(fahrenheit.scale.stops?.map((stop) => stop.value)).toEqual([55, 68, 76, 85]);
    expect(explicitStops.scale.stops?.map((stop) => stop.value)).toEqual([0, 1]);
    expect(perEntity.entities[1]?.scale?.stops?.map((stop) => stop.value)).toEqual([13, 20, 24.5, 29.5]);
  });

  it("infers the preset from the active entity rather than the first", () => {
    const card = {
      entities: ["sensor.room_temperature", "sensor.example_power"],
    };

    const first = normalizeConfig(card, hass, 0);
    const second = normalizeConfig(card, hass, 1);

    expect(first.scale.preset).toBe("temperature");
    expect(first.bucket.interval).toBe("day");
    expect(first.range.days).toBe(30);

    expect(second.scale.preset).toBe("power");
    expect(second.bucket.interval).toBe("hour");
    expect(second.bucket.value).toBe("mean");
    expect(second.range.days).toBe(14);
    expect(second.scale.unit).toBeUndefined();
  });

  it("keeps an explicit card scale preset ahead of the active entity's inferred one", () => {
    const config = normalizeConfig(
      {
        scale: { preset: "humidity" },
        entities: ["sensor.room_temperature", "sensor.example_power"],
      },
      hass,
      1,
    );

    expect(config.scale.preset).toBe("humidity");
    expect(config.scale.unit).toBe("%");
  });

  it("falls back to the first entity when the active index is out of range", () => {
    const card = {
      entities: ["sensor.room_temperature", "sensor.example_power"],
    };

    expect(normalizeConfig(card, hass, 7).scale.preset).toBe("temperature");
    expect(normalizeConfig(card, hass, -1).scale.preset).toBe("temperature");
    expect(normalizeConfig(card, hass).scale.preset).toBe("temperature");
  });

  it("estimates hourly cells", () => {
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { hours: 48 },
      bucket: { interval: "hour", value: "mean" },
    });

    expect(estimateCellCount(config, new Date("2026-05-16T12:00:00Z"))).toBe(48);
  });
});

describe("explicit Auto preset", () => {
  const energy = "sensor.energy";
  const temperature = "sensor.celsius";
  const states = {
    ...hass.states,
    [energy]: { entity_id: energy, state: "51", attributes: { unit_of_measurement: "kWh" } },
    [temperature]: { entity_id: temperature, state: "21", attributes: { unit_of_measurement: "°C" } },
  };
  const autoHass = { ...hass, states };
  const entities = [energy, temperature, "sensor.example_power"];

  it.each([
    [0, "energy_delta", "day", "change", 30],
    [1, "temperature", "day", "mean", 30],
    [2, "power", "hour", "mean", 14],
  ] as const)("uses active entity %i for its scale, bucket and range", (index, preset, interval, value, days) => {
    const config = normalizeConfig({ entities, scale: { preset: "auto" } }, autoHass, index);
    expect(config).toEqual(normalizeConfig({ entities }, autoHass, index));
    expect(config.bucket).toEqual({ interval, value });
    expect(config.scale.preset).toBe(preset);
    expect(config.range.days).toBe(days);
  });

  it("infers each entity scale independently of the card and retains explicit overrides", () => {
    const stops = [{ value: 7, color: "#abcdef" }];
    const bounds = { min: 2, max: 15, stops };
    const config = normalizeConfig({
      entities: [
        { entity: energy, scale: { preset: "auto", ...bounds } },
        { entity: temperature, scale: { preset: "auto" } },
      ],
      scale: { preset: "auto", ...bounds },
      bucket: { interval: "week", value: "max" },
      range: { days: 14 },
    }, autoHass);
    expect(config.scale).toMatchObject({ preset: "energy_delta", ...bounds });
    expect(config.bucket).toEqual({ interval: "week", value: "max" });
    expect(config.range.days).toBe(14);
    expect(config.entities[0]?.scale).toMatchObject({ preset: "energy_delta", ...bounds });
    const merged = { ...config.scale, ...config.entities[1]?.scale };
    expect(merged).toMatchObject({ preset: "temperature", min: undefined, max: undefined, unit: "°" });
    expect(merged.stops?.map((stop) => stop.value)).toEqual([13, 20, 24.5, 29.5]);
  });
});

describe("Celsius temperature preset configuration", () => {
  const temperatureHass: HomeAssistant = {
    ...hass,
    states: {
      ...hass.states,
      "sensor.celsius": {
        entity_id: "sensor.celsius",
        state: "21.5",
        attributes: { device_class: "temperature", unit_of_measurement: "°C" },
      },
    },
  };

  it.each([
    ["sensor.celsius", undefined, [13, 20, 24.5, 29.5]],
    ["sensor.celsius", "temperature", [13, 20, 24.5, 29.5]],
    ["sensor.room_temperature", undefined, [55, 68, 76, 85]],
    ["sensor.room_temperature", "temperature", [55, 68, 76, 85]],
  ])("resolves %s with preset %s without changing the display unit", (entity, preset, stops) => {
    const config = normalizeConfig({ entity, scale: { preset } }, temperatureHass);
    expect(config.scale.preset).toBe("temperature");
    expect(config.scale.stops?.map((stop) => stop.value)).toEqual(stops);
    expect(config.scale.unit).toBe("°");
  });

  it("switches inferred comfort bands with the selected entity and back", () => {
    const card = { entities: ["sensor.room_temperature", "sensor.celsius"] };
    for (const activeIndex of [0, 1, 0]) {
      const config = normalizeConfig(card, temperatureHass, activeIndex);
      expect(config.scale.stops?.map((stop) => stop.value)).toEqual(
        activeIndex === 1 ? [13, 20, 24.5, 29.5] : [55, 68, 76, 85],
      );
    }
  });

  it("resolves each entity's explicit temperature preset using its own state", () => {
    const card = {
      scale: { preset: "humidity" },
      entities: ["sensor.room_temperature", "sensor.celsius"].map((entity) => ({
        entity, scale: { preset: "temperature" },
      })),
    };
    for (const activeIndex of [0, 1]) {
      const config = normalizeConfig(card, temperatureHass, activeIndex);
      expect(config.scale.preset).toBe("humidity");
      for (const [index, stops] of [[0, [55, 68, 76, 85]], [1, [13, 20, 24.5, 29.5]]] as const) {
        const merged = { ...config.scale, ...config.entities[index]?.scale };
        expect(merged.preset).toBe("temperature");
        expect(merged.stops?.map((stop) => stop.value)).toEqual(stops);
        expect(merged.unit).toBe("°");
        expect(merged.min).toBeUndefined();
        expect(merged.max).toBeUndefined();
      }
    }
  });

  it("keeps user stops, bounds and display units ahead of Celsius defaults at both levels", () => {
    const stops = [{ value: 5, color: "#000000" }, { value: 35, color: "#ffffff" }];
    const overrides = { preset: "temperature", stops, min: 5, max: 35, unit: "custom °F" };
    const card = normalizeConfig({ entity: "sensor.celsius", scale: overrides }, temperatureHass);
    expect(card.scale).toMatchObject(overrides);
    const entity = normalizeConfig({
      scale: { preset: "humidity" },
      entities: [{ entity: "sensor.celsius", scale: overrides }],
    }, temperatureHass);
    expect({ ...entity.scale, ...entity.entities[0]?.scale }).toMatchObject(overrides);
    expect(temperatureHass.states["sensor.celsius"]?.state).toBe("21.5");
  });

  it("treats scale.unit as a display override, not a request to convert sensor values", () => {
    const config = normalizeConfig({
      entity: "sensor.celsius", scale: { preset: "temperature", unit: "°F" },
    }, temperatureHass);
    expect(config.scale.unit).toBe("°F");
    expect(config.scale.stops?.map((stop) => stop.value)).toEqual([13, 20, 24.5, 29.5]);
    const perEntity = normalizeConfig({
      entities: [{ entity: "sensor.celsius", scale: { preset: "temperature", unit: "kelvin label" } }],
    }, temperatureHass);
    expect(perEntity.entities[0]?.scale?.unit).toBe("kelvin label");
    expect(perEntity.entities[0]?.scale?.stops?.map((stop) => stop.value)).toEqual([13, 20, 24.5, 29.5]);
  });

  it("does not reinterpret explicit non-temperature presets on Celsius sensors", () => {
    const config = normalizeConfig({
      entity: "sensor.celsius", scale: { preset: "humidity" },
    }, temperatureHass);
    expect(config.scale.stops?.map((stop) => stop.value)).toEqual([0, 50, 75, 100]);
    expect(config.scale.unit).toBe("%");
  });

  it("retains Fahrenheit defaults for a temperature preset with unknown entity metadata", () => {
    const config = normalizeConfig({ entity: "sensor.missing", scale: { preset: "temperature" } });
    expect(config.scale.stops?.map((stop) => stop.value)).toEqual([55, 68, 76, 85]);
  });
});

describe("calculateRange", () => {
  it("uses explicit start and end dates", () => {
    const range = calculateRange({
      start: "2026-05-01T00:00:00Z",
      end: "2026-05-02T00:00:00Z",
      align: "rolling",
    });

    expect(range.start.toISOString()).toBe("2026-05-01T00:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-05-02T00:00:00.000Z");
  });

  it("can align day ranges to local midnight boundaries", () => {
    const range = calculateRange(
      { days: 14, align: "day" },
      new Date(2026, 4, 16, 15, 45, 30),
    );

    expect(range.start.getHours()).toBe(0);
    expect(range.start.getMinutes()).toBe(0);
    expect(range.end.getHours()).toBe(0);
    expect(range.end.getMinutes()).toBe(0);
    expect((range.end.getTime() - range.start.getTime()) / 86_400_000).toBe(14);
  });

  it("uses fixed day boundaries when alignment is omitted from card config", () => {
    const config = normalizeConfig({
      entity: "sensor.room_temperature",
      range: { hours: 24 },
      bucket: { interval: "hour", value: "mean" },
    });
    const range = calculateRange(config.range, new Date(2026, 4, 16, 15, 45, 30));

    expect(range.start.getHours()).toBe(0);
    expect(range.start.getMinutes()).toBe(0);
    expect(range.end.getHours()).toBe(0);
    expect(range.end.getMinutes()).toBe(0);
    expect((range.end.getTime() - range.start.getTime()) / 3_600_000).toBe(24);
  });
});

describe("calculateRange across DST transitions", () => {
  const originalTz = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = "America/New_York";
  });

  afterAll(() => restoreTimeZone(originalTz));

  it("parses exact date-only range boundaries as local midnight", () => {
    const range = calculateRange({
      start: "2026-05-01",
      end: "2026-05-02",
      align: "rolling",
    });

    expect(range.start.getFullYear()).toBe(2026);
    expect(range.start.getMonth()).toBe(4);
    expect(range.start.getDate()).toBe(1);
    expect(range.start.getHours()).toBe(0);
    expect(range.start.getMinutes()).toBe(0);
    expect(range.end.getFullYear()).toBe(2026);
    expect(range.end.getMonth()).toBe(4);
    expect(range.end.getDate()).toBe(2);
    expect(range.end.getHours()).toBe(0);
    expect(range.end.getMinutes()).toBe(0);
  });

  it("keeps day-aligned hour windows on local midnight when the day is 23 or 25 hours", () => {
    const springOffset = new Date(2026, 2, 8, 12).getTimezoneOffset();
    const winterOffset = new Date(2026, 2, 7, 12).getTimezoneOffset();
    expect(springOffset).not.toBe(winterOffset);

    const springForward = calculateRange({ hours: 24, align: "day" }, new Date(2026, 2, 8, 15));
    expect(springForward.start.getTime()).toBe(new Date(2026, 2, 8, 0, 0, 0, 0).getTime());
    expect(springForward.end.getTime()).toBe(new Date(2026, 2, 9, 0, 0, 0, 0).getTime());

    const fallBack = calculateRange({ hours: 24, align: "day" }, new Date(2026, 10, 1, 15));
    expect(fallBack.start.getTime()).toBe(new Date(2026, 10, 1, 0, 0, 0, 0).getTime());
    expect(fallBack.end.getTime()).toBe(new Date(2026, 10, 2, 0, 0, 0, 0).getTime());

    const week = calculateRange({ hours: 168, align: "day" }, new Date(2026, 2, 12, 15));
    expect(week.start.getTime()).toBe(new Date(2026, 2, 6, 0, 0, 0, 0).getTime());
  });

  it("keeps rolling hour windows on absolute elapsed time", () => {
    const now = new Date(2026, 2, 8, 15);
    const rolling = calculateRange({ hours: 24, align: "rolling" }, now);

    expect(rolling.end.getTime()).toBe(now.getTime());
    expect(now.getTime() - rolling.start.getTime()).toBe(24 * 3_600_000);
  });
});

describe("normalizeConfig range validation", () => {
  it("rejects zero-length day ranges at config time", () => {
    expect(() =>
      normalizeConfig({ entity: "sensor.room_temperature", range: { days: 0 } }),
    ).toThrow(/range.days/);
  });

  it("rejects reversed explicit start and end dates at config time", () => {
    expect(() =>
      normalizeConfig({
        entity: "sensor.room_temperature",
        range: { start: "2026-05-02T00:00:00Z", end: "2026-05-01T00:00:00Z" },
      }),
    ).toThrow(/start must be before end/);
  });

  it("rejects unparseable range dates at config time", () => {
    expect(() =>
      normalizeConfig({
        entity: "sensor.room_temperature",
        range: { start: "not-a-date" },
      }),
    ).toThrow(/invalid range date/);
  });

  it("rejects impossible exact date-only range values", () => {
    expect(() =>
      normalizeConfig({
        entity: "sensor.room_temperature",
        range: { start: "2026-02-30", end: "2026-03-05" },
      }),
    ).toThrow(/invalid range date/);
  });

  it("still accepts valid rolling and day-aligned ranges", () => {
    expect(() =>
      normalizeConfig({
        entity: "sensor.room_temperature",
        range: { hours: 24, align: "rolling" },
      }),
    ).not.toThrow();
    expect(() =>
      normalizeConfig({ entity: "sensor.room_temperature", range: { days: 30 } }),
    ).not.toThrow();
  });
});

describe("configuration input validation", () => {
  it.each([
    "", " ", "sensor.a,sensor.b", "sensor.", ".a", "sensor.a.b",
    "sensor.a b", "sensor.a\n", " sensor.a", "sensor.a\t", "sensor.a\u0000",
    "toString", "constructor", "__proto__", null, 42,
  ])("requires a single domain.object_id for %j", (value) => {
    const entity = value as string;
    expect(() => normalizeConfig({ entity })).toThrow(/entity/i);
    expect(() => normalizeConfig({ entities: ["sensor.valid", { entity }] })).toThrow(/entity/i);
  });

  it("uses only own state entries for names and preset inference", () => {
    const entity = "sensor.room_temperature";
    const config = normalizeConfig({ entity }, { ...hass, states: Object.create(hass.states) });
    expect(config.entities[0]?.name).toBe(entity);
    expect(config.scale.preset).toBe("auto");
  });

  it.each(["toString", "constructor", "__proto__"])("uses the default preset for %s", (preset) => {
    expect(resolvePreset(preset)).toBe(resolvePreset("auto"));
  });

  const base = { entity: "sensor.example" };
  const bothLevels = (scale: ScaleConfig) => [
    { ...base, scale },
    { entities: [base, { entity: "sensor.second", scale }] },
  ];

  it.each(["min", "max"])("requires a finite scale.%s at both levels", (key) => {
    for (const value of [NaN, Infinity, -Infinity, "0", null]) {
      for (const config of bothLevels({ [key]: value })) {
        expect(() => normalizeConfig(config)).toThrow(`scale.${key}`);
      }
    }
  });

  it("requires finite stop values and full color tokens at both levels", () => {
    const colors = [null, 0, {}, "", "000000", "fff", "0#00", "#ffff", "#ggg", "#fff\n",
      "red", "rgb(1,2)", "rgb(256,0,0)", "rgb(-1,0,0)", "rgb(1.5,0,0)", "rgb(1,2,3) extra"];
    const invalid = [null, {}, "stops", [null], [42], [{}], Array(1),
      ...[NaN, Infinity, -Infinity, null, "1"].map((value) => [{ value, color: "#fff" }]),
      ...colors.map((color) => [{ value: 0, color }])];
    for (const stops of invalid) {
      for (const config of bothLevels({ stops: stops as ScaleConfig["stops"] })) {
        expect(() => normalizeConfig(config)).toThrow("scale.stops");
      }
    }
  });

  it("normalizes both levels to six-digit colors and preserves labels", () => {
    const scale = { stops: [
      { value: 0, color: "#aBc", label: "Low" },
      { value: 1, color: "rgb(0, 16,255)" },
    ] };
    for (const config of bothLevels(scale)) {
      const normalized = normalizeConfig(config);
      expect((normalized.entities[1]?.scale ?? normalized.scale).stops).toEqual([
        { value: 0, color: "#aabbcc", label: "Low" }, { value: 1, color: "#0010ff" },
      ]);
    }
    expect(scale.stops[0]?.color).toBe("#aBc");
  });
});

describe("YAML configuration admission", () => {
  const entity = "sensor.example";
  const read = (input: unknown) => normalizeConfig(input as Parameters<typeof normalizeConfig>[0]);

  it("requires a mapping for the card", () => {
    for (const value of [null, false, [], "config"]) {
      expect(() => read(value)).toThrow(/config.*object/i);
    }
  });

  it.each(["range", "bucket", "data", "missing", "scale", "layout", "navigation", "axes", "tiles", "legend", "tooltip"])(
    "requires a mapping for %s", (section) => {
      for (const value of [null, true, [], "value", new Date()]) {
        expect(() => read({ entity, [section]: value })).toThrow(section);
      }
    },
  );

  it("requires an entities list with named entity entries", () => {
    expect(() => read({ entity, entities: entity })).toThrow(/entities.*array/);
    for (const entry of [null, true, [], {}, { entity: 7 }, " "]) {
      expect(() => read({ entities: [entry] })).toThrow("entities[0]");
    }
    expect(() => read({ entities: [{ entity, scale: false }] })).toThrow("entities[0].scale");
    expect(() => read({ entities: [{ entity, scale: { ignore_zero: 1 } }] })).toThrow("ignore_zero");
  });

  it.each([
    ["bucket", "interval", "hours"], ["bucket", "interval", "15minute"],
    ["bucket", "value", "average"], ["data", "provider", "recorder"],
    ["missing", "mode", "carry"], ["navigation", "mode", "menu"],
    ["range", "align", "daily"], ["layout", "mode", "hourly"],
    ["layout", "bound_to_grid", "true"], ["scale", "ignore_zero", 0],
    ["scale", "invert", "false"], ["data", "prefetch", 1],
    ["data", "defer_until_visible", null], ["axes", "show", "yes"],
    ["axes", "x_labels", 1], ["axes", "y_labels", "true"], ["axes", "show_key", []],
    ["tiles", "show_values", "false"], ["tiles", "show_value_toggle", 0],
    ["legend", "show", 1], ["tooltip", "show", "on"],
  ])("validates %s.%s", (section, field, value) => {
    expect(() => read({ entity, [section]: { [field]: value } })).toThrow(`${section}.${field}`);
  });

  it("requires a boolean debug flag", () => {
    expect(() => read({ entity, debug: "false" })).toThrow("debug");
  });

  it.each([["data", "raw_history_hours", "24h"], ["data", "max_cells", "5k"],
    ["range", "hours", "24"], ["range", "days", "1"]])(
    "requires a finite positive number for %s.%s", (section, field, text) => {
      for (const value of [text, 0, -1, NaN, Infinity, false, null, {}]) {
        expect(() => read({ entity, [section]: { [field]: value } })).toThrow(`${section}.${field}`);
      }
    },
  );

  it("supplies omitted resource limits and preserves positive numeric limits", () => {
    expect(read({ entity }).data).toMatchObject({ raw_history_hours: 24, max_cells: 5000 });
    const data = { raw_history_hours: 0.5, max_cells: 1.5 };
    expect(read({ entity, data }).data).toMatchObject(data);
  });

  it.each(["start", "end"])("accepts strings and valid YAML timestamps for range.%s", (field) => {
    for (const value of [true, 0, "", null, [], new Date(NaN)]) {
      expect(() => read({ entity, range: { [field]: value } })).toThrow(`range.${field}`);
    }
  });

  it("preserves both YAML timestamp instants to the millisecond", () => {
    const start = new Date("2026-01-01T01:02:03.456Z");
    const end = new Date("2026-01-02T04:05:06.789Z");
    const config = read({ entity, range: { start, end } });
    expect(calculateRange(config.range)).toEqual({ start, end });
  });

  it("preserves fractional local days across month boundaries", () => {
    for (const day of [1, 15, 31]) {
      const range = calculateRange({ days: 1.5, align: "day" }, new Date(2026, 0, day, 18));
      expect(range.start).toEqual(new Date(2026, 0, day - 1, 12));
      expect(range.end).toEqual(new Date(2026, 0, day + 1));
    }
  });
});
