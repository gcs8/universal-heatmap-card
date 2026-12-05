import { afterEach, expect, it, vi } from "vitest";
import { CARD_TAG } from "../src/types";

afterEach(() => { vi.unstubAllGlobals(); });

it("preserves other picker entries and registers this card once across module loads", async () => {
  const other = { type: "another-card" };
  vi.stubGlobal("window", { customCards: [other] });
  vi.resetModules();
  await import("../src/card");
  vi.resetModules();
  await import("../src/card");
  expect(window.customCards).toEqual([other, expect.objectContaining({ type: CARD_TAG })]);
});

it("loads without a window", async () => {
  vi.stubGlobal("window", undefined);
  vi.resetModules();
  await expect(import("../src/card")).resolves.toHaveProperty("UniversalHeatmapCard");
});
