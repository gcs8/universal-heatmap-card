import { afterEach, describe, expect, it, vi } from "vitest";
import type { HeatmapCardConfig, HistoryStateRow, HomeAssistant, StatisticsRow } from "../src/types";

vi.mock("../src/card", () => ({}));

const config: HeatmapCardConfig = {
  entities: ["sensor.first", "sensor.second"],
  range: { hours: 2, align: "rolling" },
};
const fixture = {
  generated_at: "2022-09-10T20:00:00Z",
  config,
  states: {},
  statistics: {
    "sensor.first": [{ start: "2022-09-10T19:00:00Z", mean: 2 }],
    "sensor.second": [{ start: "2022-09-10T19:00:00Z", mean: 17 }],
  },
};

async function openDemo(response: Response, rejectTitle?: string) {
  const note = { textContent: "" };
  const card = {
    hass: undefined as HomeAssistant | undefined,
    setConfig: vi.fn((next: HeatmapCardConfig) => {
      if (rejectTitle && next.title === rejectTitle) throw new Error("Invalid card configuration");
    }),
    requestUpdate: vi.fn(),
  };
  vi.resetModules();
  vi.stubGlobal("HTMLElement", class {});
  vi.stubGlobal("customElements", { get: () => true });
  vi.stubGlobal("document", {
    querySelector: (selector: string) => selector === "#demo-note" ? note : null,
    createElement: () => card,
  });
  vi.stubGlobal("fetch", async () => response);
  await import("../demo/demo");
  return { note, card };
}

afterEach(() => vi.unstubAllGlobals());

describe("demo fixture playback", () => {
  it("uses the requested history series and the recorded window of the active view", async () => {
    const { card, note } = await openDemo(Response.json({
      ...fixture,
      views: [{ id: "detail", label: "Detail", config: { ...config, range: { hours: 1, align: "rolling" } } }],
    }));
    expect(note.textContent).toContain("Static local");
    const range = card.setConfig.mock.lastCall?.[0].range;
    expect(range?.start).toBe("2022-09-10T19:00:00.000Z");
    expect(range?.end).toBe("2022-09-10T20:00:00.000Z");
    const series = await card.hass!.callWS<Record<string, StatisticsRow[]>>({
      type: "recorder/statistics_during_period", statistic_ids: ["sensor.second"],
      start_time: range?.start, end_time: range?.end,
    });
    expect(series["sensor.second"]).toEqual(fixture.statistics["sensor.second"]);
    const history = (id: string) => card.hass!.callApi!<HistoryStateRow[][]>(
      "GET", `history/period/2022-09-10T19:00:00Z?minimal_response&filter_entity_id=${id}`,
    );
    expect((await history("sensor%2Esecond"))[0]?.[0]?.state).toBe("17");
    expect(await history("sensor.unknown")).toEqual([[]]);
  });

  it("retains explicit snapshot endpoints", async () => {
    const range = { start: "2022-09-08T00:00:00Z", end: "2022-09-09T00:00:00Z" };
    const { card } = await openDemo(Response.json({ ...fixture, config: { ...config, range } }));
    const actual = card.setConfig.mock.lastCall?.[0].range;
    expect(new Date(actual!.start!).getTime()).toBe(Date.parse(range.start));
    expect(new Date(actual!.end!).getTime()).toBe(Date.parse(range.end));
  });

  it.each([
    ["invalid JSON", () => new Response("{")],
    ["null fixture", () => Response.json(null)],
    ["invalid timestamp", () => Response.json({ ...fixture, generated_at: "unknown" })],
    ["invalid bucket interval", () => Response.json({ ...fixture, config: { ...config, bucket: { interval: "other" } } })],
    ["missing statistics", () => Response.json({ ...fixture, statistics: undefined })],
    ["invalid card configuration", () => Response.json({ ...fixture, config: { ...config, title: "Rejected" } })],
  ] as const)("shows synthetic data and a visible reason after %s", async (_reason, response) => {
    const { card, note } = await openDemo(response(), "Rejected");
    expect(card.setConfig.mock.lastCall?.[0].title).toBe("Power Demo");
    expect(note.textContent).toMatch(/local fixture.*synthetic/i);
  });

  it("opens the normal synthetic demo when no local file exists", async () => {
    const { card, note } = await openDemo(new Response(null, { status: 404 }));
    expect(card.setConfig.mock.lastCall?.[0].title).toBe("Power Demo");
    expect(note.textContent).toContain("Generated fixture");
  });
});
