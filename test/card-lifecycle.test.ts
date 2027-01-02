import { withTimeZone } from "./helpers/tz";
import { LitElement, nothing, type TemplateResult } from "lit";
import { calculateRange, normalizeConfig } from "../src/config";
import { generateBucketWindows } from "../src/data/buckets";
import { estimateCanvasHeight, estimateCardChromeHeight, sectionSpanHeight } from "../src/layout";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetHeatmapRequestQueueForTests, scheduleHeatmapRequest } from "../src/data/request-queue";
import { buildScale } from "../src/scale";
import type { BucketValue, HeatmapCardConfig, HeatmapRenderLayout, HomeAssistant, NormalizedConfig, ProviderResult, ScaleModel, TooltipState } from "../src/types";

vi.mock("../src/data/provider", () => ({ fetchHeatmapBuckets: vi.fn() }));
const { fetchHeatmapBuckets } = await import("../src/data/provider");
// Lit's Node HTMLElement shim is sufficient for these method-level contracts.
// Real rendering and native ResizeObserver behavior are qualified separately.
vi.stubGlobal("window", { devicePixelRatio: 2 });
const { UniversalHeatmapCard } = await import("../src/card");

type Card = InstanceType<typeof UniversalHeatmapCard>;
interface Internals {
  render(): unknown;
  _normalized: NormalizedConfig;
  _activeIndex: number;
  _debug: boolean;
  _loadSeq: number;
  _visibleForLoad: boolean;
  _deferredLoadPending: boolean;
  updated(changed: Map<string, unknown>): void;
  _buckets: BucketValue[];
  _scale?: ScaleModel;
  _warning?: string;
  _error?: string;
  _loading: boolean;
  _inFlightKey?: string;
  _renderLayout?: HeatmapRenderLayout;
  _placement?: unknown;
  _renderSummary(): unknown;
  _renderLegend(): unknown;
  _renderNavigation(): TemplateResult;
  _calculateLayout(width: number, maxHeight?: number): HeatmapRenderLayout;
  _requestActiveSeriesLoad(): void;
  _tooltip?: TooltipState;
  _cache: Map<string, { result: ProviderResult; scale: ScaleModel; loadedAt: number }>;
  _seriesCacheKey(config: NormalizedConfig, entity: NormalizedConfig["entities"][number]): string;
  _loadActiveSeries(): Promise<void>;
  _setupResizeObserver(): void;
  _drawHeatmap(): void;
  _drawAxes(ctx: CanvasRenderingContext2D, layout: HeatmapRenderLayout): void;
  _handleCanvasMove(event: MouseEvent): void;
}
const inside = (card: Card) => card as unknown as Internals;
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
function result(value: number, warning?: string): ProviderResult {
  return {
    source: "statistics", warning,
    buckets: [{ start: new Date(2026, 0, 1, 12), end: new Date(2026, 0, 1, 13), value, source: "statistics", quality: "ok" }],
  };
}
function cardFixture(): Card {
  const card = new UniversalHeatmapCard();
  const state = inside(card);
  state._normalized = normalizeConfig({
    entities: ["sensor.a", "sensor.b"], bucket: { interval: "hour" },
    data: { defer_until_visible: false },
  });
  card.hass = { states: {}, callWS: vi.fn() };
  return card;
}
function cacheB(card: Card): ProviderResult {
  const state = inside(card);
  const data = result(200, "B warning");
  const key = state._seriesCacheKey(state._normalized, state._normalized.entities[1]!);
  state._cache.set(key, { result: data, scale: buildScale(data.buckets, state._normalized.scale), loadedAt: Date.now() });
  return data;
}
async function select(card: Card, index: number): Promise<void> {
  inside(card)._activeIndex = index;
  return inside(card)._loadActiveSeries();
}

beforeEach(() => {
  vi.stubGlobal("window", { devicePixelRatio: 2 });
  vi.mocked(fetchHeatmapBuckets).mockReset();
});
afterEach(() => {
  resetHeatmapRequestQueueForTests();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function canvasFixture(card: Card, width = 640) {
  const state = inside(card);
  const wrap = { clientWidth: width };
  const ctx = {
    globalAlpha: 1, fillStyle: "",
    setTransform: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(),
    strokeText: vi.fn(),
    save: vi.fn(), restore: vi.fn(), fillText: vi.fn(), beginPath: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
  };
  const canvas = { parentElement: wrap, style: {}, width: 0, height: 0, getContext: () => ctx };
  Object.defineProperty(card, "renderRoot", { configurable: true, value: {
    querySelector: (selector: string) => selector === "canvas" ? canvas : selector === ".canvas-wrap" ? wrap : null,
  } });
  state._buckets = Array.from({ length: 24 }, (_, hour) => ({
    ...result(hour).buckets[0]!, start: new Date(2026, 0, 1, hour), end: new Date(2026, 0, 1, hour + 1),
  }));
  state._scale = buildScale(state._buckets, state._normalized.scale);
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  return { wrap, ctx, canvas };
}

describe("card update filtering", () => {
  it("keeps unrelated updates idle and admits entity, locale and expiry changes", async () => {
    const card = new UniversalHeatmapCard();
    const makeEntity = (id: string) => ({ entity_id: id, state: "1", attributes: {} });
    const a = makeEntity("sensor.a");
    const b = makeEntity("sensor.b");
    const hass = { states: { "sensor.a": a, "sensor.b": b }, callWS: vi.fn() };
    card.hass = hass;
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(result(1));
    card.setConfig({ entities: ["sensor.a", "sensor.b"] });
    await tick();
    // Exercise Lit's own scheduling, without mounting a DOM in the Node host.
    const schedule = vi.spyOn(card, "requestUpdate");
    card.hass = { ...hass, states: { ...hass.states, "sensor.other": makeEntity("sensor.other") } };
    expect(schedule).not.toHaveBeenCalled();
    expect(card.hass?.states["sensor.other"]?.entity_id).toBe("sensor.other");
    card.hass = { ...hass, states: { ...hass.states, "sensor.b": { ...b, state: "2" } } };
    expect(schedule).toHaveBeenCalled();
    schedule.mockClear();
    card.hass = { ...card.hass, locale: { language: "fr" } };
    expect(schedule).toHaveBeenCalled();
    schedule.mockClear();
    for (const entry of inside(card)._cache.values()) entry.loadedAt = 0;
    card.hass = { ...card.hass };
    expect(schedule).toHaveBeenCalled();
  });

  it("keeps deferred off-screen cards idle across unrelated hass updates", () => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
    const card = new UniversalHeatmapCard();
    const state = inside(card);
    const makeEntity = (id: string, value = "1") => ({ entity_id: id, state: value, attributes: {} });
    const a = makeEntity("sensor.a");
    card.setConfig({ entity: "sensor.a", data: { defer_until_visible: true } });
    state._visibleForLoad = false;
    const hass = { states: { "sensor.a": a }, callWS: vi.fn() };
    card.hass = hass;
    state._requestActiveSeriesLoad();
    expect(state._deferredLoadPending).toBe(true);

    const schedule = vi.spyOn(card, "requestUpdate");
    card.hass = { ...hass, states: { ...hass.states, "sensor.other": makeEntity("sensor.other") } };
    expect(schedule).not.toHaveBeenCalled();
    card.hass = { ...hass, states: { ...hass.states, "sensor.a": makeEntity("sensor.a", "2") } };
    expect(schedule).toHaveBeenCalledTimes(1);
  });

  it("revokes an obsolete request when the replacement config arrives without hass", async () => {
    const card = new UniversalHeatmapCard();
    card.hass = { states: {}, callWS: vi.fn() };
    const old = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(old.promise);
    card.setConfig({ entity: "sensor.a" });
    await tick();
    card.hass = undefined;
    card.setConfig({ entity: "sensor.b" });
    old.resolve(result(1));
    await tick();
    expect(inside(card)._cache.size).toBe(0);
    expect(inside(card)._buckets).toEqual([]);
    expect(inside(card)._loading).toBe(false);
  });

  it("reuses fresh and pending loads through visual edits and bounds stored series", async () => {
    const card = new UniversalHeatmapCard();
    card.hass = { states: {}, callWS: vi.fn() };
    const first = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(first.promise).mockResolvedValue(result(2));
    const config = { entity: "sensor.a", data: { refresh_interval: 0 } };
    card.setConfig(config);
    await tick();
    card.setConfig({ ...config, title: "New title" });
    first.resolve(result(1));
    await tick();
    card.setConfig({ ...config, tiles: { show_values: true } });
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
    expect(inside(card)._buckets[0]?.value).toBe(1);
    for (let i = 0; i < 65; i++) {
      card.setConfig({ ...config, entity: `sensor.series_${i}` });
      await tick();
    }
    expect(inside(card)._cache.size).toBeLessThanOrEqual(64);
    card.setConfig(config);
    await tick();
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(67);
  });
});

describe("card load ownership", () => {
  function expectEmptyDisplay(state: Internals) {
    expect(state._buckets).toEqual([]);
    expect(state._scale).toBeUndefined();
    expect(state._renderLayout).toBeUndefined();
    expect(state._placement).toBeUndefined();
    expect(state._tooltip).toBeUndefined();
    expect(state._renderSummary()).toBe(nothing);
    expect(state._renderLegend()).toBe(nothing);
  }

  it.each(["resolve", "reject"] as const)("clears displayed A while uncached B is queued, then %s", async (completion) => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx, canvas } = canvasFixture(card);
    vi.mocked(fetchHeatmapBuckets).mockResolvedValueOnce(result(10));
    await select(card, 0);
    state._drawHeatmap();
    state._tooltip = { bucket: state._buckets[0]!, label: "A", x: 1, y: 1 };
    expect(state._renderSummary()).not.toBe(nothing);
    expect(state._renderLegend()).not.toBe(nothing);
    ctx.clearRect.mockClear();
    state._normalized.data.max_concurrent_requests = 1;
    const blocker = deferred<void>();
    const blocked = scheduleHeatmapRequest(() => blocker.promise, { maxConcurrent: 1 });
    const pending = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise);
    const load = select(card, 1);
    // Clearing must not wait for the shared queue, a provider result or Lit's next draw.
    expect(state._loading).toBe(true);
    expectEmptyDisplay(state);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, canvas.width, canvas.height);
    blocker.resolve();
    await blocked;
    await tick();
    if (completion === "resolve") pending.resolve(result(200));
    else pending.reject(new Error("B failed"));
    await load;
    expect(state._loading).toBe(false);
    if (completion === "resolve") {
      expect(state._buckets[0]?.value).toBe(200);
      expect(state._scale).toBeDefined();
      state._drawHeatmap();
      expect(state._renderLayout).toBeDefined();
    } else {
      expect(state._error).toBe("B failed");
      expectEmptyDisplay(state);
    }
    // A remains cached and can be restored after B's success or failure.
    await select(card, 0);
    expect(state._buckets[0]?.value).toBe(10);
    expect(state._error).toBeUndefined();
  });

  it.each(["resolve", "reject"] as const)("retains same-key data during refresh, then %s", async (completion) => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx } = canvasFixture(card);
    vi.mocked(fetchHeatmapBuckets).mockResolvedValueOnce(result(10));
    await select(card, 0);
    state._drawHeatmap();
    const buckets = state._buckets;
    const scale = state._scale;
    const layout = state._renderLayout;
    for (const cached of state._cache.values()) cached.loadedAt = 0;
    const pending = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise);
    ctx.clearRect.mockClear();
    const load = select(card, 0);
    expect(state._buckets).toBe(buckets);
    expect(state._scale).toBe(scale);
    expect(state._renderLayout).toBe(layout);
    expect(ctx.clearRect).not.toHaveBeenCalled();
    if (completion === "resolve") pending.resolve(result(20));
    else pending.reject(new Error("refresh failed"));
    await load;
    if (completion === "resolve") expect(state._buckets[0]?.value).toBe(20);
    else {
      // Current failures discard stale data, matching the existing bucket policy.
      expect(state._error).toBe("refresh failed");
      expectEmptyDisplay(state);
      expect(ctx.clearRect).toHaveBeenCalled();
    }
  });

  it("clears a different series even when its load is deferred until visible", async () => {
    const card = cardFixture();
    const state = inside(card);
    canvasFixture(card);
    vi.mocked(fetchHeatmapBuckets).mockResolvedValueOnce(result(10));
    await select(card, 0);
    state._drawHeatmap();
    state._normalized.data.defer_until_visible = true;
    vi.stubGlobal("IntersectionObserver", class {});
    Object.assign(state, { _visibleForLoad: false, _activeIndex: 1 });
    state._requestActiveSeriesLoad();
    expectEmptyDisplay(state);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
  });

  it.each(["resolve", "reject"] as const)("invalidates in-flight A before deferring B, then ignores A %s", async (completion) => {
    const card = cardFixture();
    const state = inside(card);
    canvasFixture(card);
    const old = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(old.promise);
    const load = select(card, 0);
    await tick();
    state._normalized.data.defer_until_visible = true;
    vi.stubGlobal("IntersectionObserver", class {});
    Object.assign(state, { _visibleForLoad: false, _activeIndex: 1 });
    state._requestActiveSeriesLoad();
    expectEmptyDisplay(state);
    if (completion === "resolve") old.resolve(result(10, "obsolete A warning"));
    else old.reject(new Error("obsolete A error"));
    await load;
    expectEmptyDisplay(state);
    expect(state._error).toBeUndefined();
    expect(state._warning).toBeUndefined();
    expect(state._loading).toBe(false);
    expect(state._inFlightKey).toBeUndefined();
    vi.mocked(fetchHeatmapBuckets).mockResolvedValueOnce(result(200));
    Object.assign(state, { _visibleForLoad: true });
    await select(card, 1);
    expect(state._buckets[0]?.value).toBe(200);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(2);
  });

  it("keeps a current same-key request owned when visibility defers another attempt", async () => {
    const card = cardFixture();
    const state = inside(card);
    canvasFixture(card);
    const pending = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise);
    const load = select(card, 0);
    await tick();
    const key = state._inFlightKey;
    state._normalized.data.defer_until_visible = true;
    vi.stubGlobal("IntersectionObserver", class {});
    Object.assign(state, { _visibleForLoad: false });
    state._requestActiveSeriesLoad();
    expect(state._inFlightKey).toBe(key);
    pending.resolve(result(10));
    await load;
    expect(state._buckets[0]?.value).toBe(10);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
  });

  it.each(["resolve", "reject"] as const)("cached B owns the display after stale A %s", async (completion) => {
    const card = cardFixture();
    const state = inside(card);
    const pending = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise);
    const b = cacheB(card);
    const aLoad = select(card, 0);
    await tick();
    await select(card, 1);
    if (completion === "resolve") pending.resolve(result(1, "stale A warning"));
    else pending.reject(new Error("stale A failure"));
    await aLoad;
    expect(state._buckets).toBe(b.buckets);
    expect(state._warning).toBe("B warning");
    expect(state._error).toBeUndefined();
    expect(state._loading).toBe(false);
    expect(state._inFlightKey).toBeUndefined();
  });

  it.each(["old-first", "new-first", "old-fails"] as const)("A -> cached B -> A restarts without a hass update: %s", async (order) => {
    const card = cardFixture();
    const state = inside(card);
    const old = deferred<ProviderResult>();
    const current = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    cacheB(card);
    const first = select(card, 0);
    await tick();
    await select(card, 1);
    const second = select(card, 0);
    await tick();
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(2);
    const key = state._inFlightKey;
    expect(key).toBeDefined();
    expect(state._loading).toBe(true);
    if (order !== "new-first") {
      if (order === "old-fails") old.reject(new Error("obsolete A failed"));
      else old.resolve(result(1, "obsolete warning"));
      await first;
      // A stale same-key finally must not clear its successor's marker.
      expect(state._inFlightKey).toBe(key);
      expect(state._loading).toBe(true);
      await select(card, 0);
      expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(2);
    }
    const accepted = result(42, "current warning");
    current.resolve(accepted);
    await second;
    if (order === "new-first") { old.resolve(result(1)); await first; }
    expect(state._buckets).toBe(accepted.buckets);
    expect(state._warning).toBe("current warning");
    expect(state._error).toBeUndefined();
    expect(state._loading).toBe(false);
    expect(state._inFlightKey).toBeUndefined();
  });

  it("skips invalidated queued A and starts reselected A at concurrency one", async () => {
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.max_concurrent_requests = 1;
    const blocker = deferred<void>();
    const blocked = scheduleHeatmapRequest(() => blocker.promise, { maxConcurrent: 1 });
    const accepted = result(42);
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(accepted);
    cacheB(card);
    const first = select(card, 0);
    await select(card, 1);
    const second = select(card, 0);
    blocker.resolve();
    await Promise.all([blocked, first, second]);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
    expect(state._buckets).toBe(accepted.buckets);
    expect(state._loading).toBe(false);
  });

  it("discards a disconnected queued load and reloads on reconnect", async () => {
    vi.spyOn(LitElement.prototype, "connectedCallback").mockImplementation(() => {});
    vi.spyOn(LitElement.prototype, "disconnectedCallback").mockImplementation(() => {});
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.max_concurrent_requests = 1;
    const blocker = deferred<void>();
    const blocked = scheduleHeatmapRequest(() => blocker.promise, { maxConcurrent: 1 });
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(result(42));

    const queued = select(card, 0);
    card.disconnectedCallback();
    state._requestActiveSeriesLoad();
    blocker.resolve();
    await Promise.all([blocked, queued]);
    await tick();
    expect(fetchHeatmapBuckets).not.toHaveBeenCalled();
    expect(state._loading).toBe(false);
    expect(state._inFlightKey).toBeUndefined();

    card.connectedCallback();
    await tick();
    expect(fetchHeatmapBuckets).toHaveBeenCalledOnce();
    expect(state._buckets[0]?.value).toBe(42);
  });

  it("deduplicates a still-current request and recovers from a current failure", async () => {
    const card = cardFixture();
    const pending = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise).mockResolvedValueOnce(result(42));
    const load = select(card, 0);
    await tick();
    await select(card, 0);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
    pending.reject(new Error("current failed"));
    await load;
    expect(inside(card)._error).toBe("current failed");
    expect(inside(card)._loading).toBe(false);
    await select(card, 0);
    expect(inside(card)._error).toBeUndefined();
    expect(inside(card)._buckets[0]?.value).toBe(42);
  });

  it("updates on locale, formatEntityName, and formatEntityState changes while skipping unrelated hass pushes", async () => {
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.refresh_interval = 300;
    const entityState = { entity_id: "sensor.a", state: "21", attributes: { friendly_name: "A" } };
    const locale = { language: "en-US", number_format: "language" };
    const formatEntityName = vi.fn(() => "Name 1");
    const formatEntityState = vi.fn(() => "21.0");
    const baseHass = {
      states: { "sensor.a": entityState },
      callWS: vi.fn(),
      locale,
      formatEntityName,
      formatEntityState,
    };
    card.hass = baseHass;
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(result(21));
    await select(card, 0);

    const requestUpdate = vi.spyOn(card, "requestUpdate");
    requestUpdate.mockClear();

    // Unrelated entity state push shares locale and formatter references -> skipped.
    card.hass = {
      ...baseHass,
      states: { "sensor.a": entityState, "sensor.unrelated": { entity_id: "sensor.unrelated", state: "1", attributes: {} } },
    };
    expect(requestUpdate).not.toHaveBeenCalled();

    // Changing formatEntityName schedules an update.
    const nextNameFormatter = vi.fn(() => "Name 2");
    card.hass = { ...card.hass, formatEntityName: nextNameFormatter };
    expect(requestUpdate).toHaveBeenCalledTimes(1);

    // Changing formatEntityState schedules an update.
    const nextStateFormatter = vi.fn(() => "21.00");
    card.hass = { ...card.hass, formatEntityState: nextStateFormatter };
    expect(requestUpdate).toHaveBeenCalledTimes(2);

    // Changing locale object (e.g. number_format) schedules an update.
    card.hass = {
      ...card.hass,
      locale: { language: "en-US", number_format: "comma_decimal" } as NonNullable<Card["hass"]>["locale"],
    };
    expect(requestUpdate).toHaveBeenCalledTimes(3);
  });
});

describe("card configuration and cache lifecycle", () => {
  it("keeps the previous config, cache and pending request after a rejected config", async () => {
    const card = new UniversalHeatmapCard();
    const state = inside(card);
    card.setConfig({ entities: ["sensor.a", "sensor.b"], data: { defer_until_visible: false } });
    const pending = deferred<ProviderResult>();
    card.hass = { states: {}, callWS: vi.fn() };
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(pending.promise);
    const b = cacheB(card);
    const load = select(card, 0);
    const { _loadSeq, _inFlightKey, _normalized } = state;
    expect(() => card.setConfig({ debug: true })).toThrow(/requires entity/);
    expect(state._debug).toBe(false);
    expect(state._loadSeq).toBe(_loadSeq);
    expect(state._inFlightKey).toBe(_inFlightKey);
    expect(state._normalized).toBe(_normalized);
    card.hass = { ...card.hass, states: {} };
    state.updated(new Map([["hass", undefined]]));
    pending.resolve(result(11));
    await load;
    expect(state._buckets[0]?.value).toBe(11);
    await select(card, 1);
    expect(state._buckets).toBe(b.buckets);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
  });

  it.each(["resolve", "reject"] as const)("ignores a detached request that settles with %s and waits for visibility again", async (completion) => {
    let intersect!: () => void;
    vi.stubGlobal("IntersectionObserver", class {
      observe() {}
      disconnect() {}
      constructor(callback: IntersectionObserverCallback) {
        intersect = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
    });
    vi.spyOn(LitElement.prototype, "connectedCallback").mockImplementation(() => {});
    vi.spyOn(LitElement.prototype, "disconnectedCallback").mockImplementation(() => {});
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.defer_until_visible = true;
    const old = deferred<ProviderResult>();
    vi.mocked(fetchHeatmapBuckets).mockReturnValueOnce(old.promise).mockResolvedValueOnce(result(12));
    card.connectedCallback();
    expect(state._deferredLoadPending).toBe(true);
    const oldIntersection = intersect;
    card.disconnectedCallback();
    expect(state._deferredLoadPending).toBe(false);
    card.connectedCallback();
    oldIntersection();
    expect(state._visibleForLoad).toBe(false);
    intersect();
    await tick();
    expect(state._loading).toBe(true);
    card.disconnectedCallback();
    expect(state._loading).toBe(false);
    expect(state._inFlightKey).toBeUndefined();
    expect(state._visibleForLoad).toBe(false);
    expect(state._deferredLoadPending).toBe(false);
    card.connectedCallback();
    if (completion === "resolve") old.resolve(result(2));
    else old.reject(new Error("old request failed"));
    await tick();
    expect(state._buckets).toEqual([]);
    expect(state._error).toBeUndefined();
    expect(state._cache.size).toBe(0);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
    intersect();
    await tick();
    expect(state._buckets[0]?.value).toBe(12);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(2);
    card.disconnectedCallback();
    expect(state._deferredLoadPending).toBe(false);
  });

  it("skips a queued load and ignores new load requests while detached", async () => {
    vi.spyOn(LitElement.prototype, "disconnectedCallback").mockImplementation(() => {});
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.max_concurrent_requests = 1;
    const blocker = deferred<void>();
    const blocked = scheduleHeatmapRequest(() => blocker.promise, { maxConcurrent: 1 });
    const queued = select(card, 0);
    card.disconnectedCallback();
    state._requestActiveSeriesLoad();
    blocker.resolve();
    await Promise.all([blocked, queued]);
    await tick();
    expect(fetchHeatmapBuckets).not.toHaveBeenCalled();
    expect(state._loading).toBe(false);
  });

  it("evicts the least recently used of 64 series, including after a cache hit", async () => {
    const card = cardFixture();
    const state = inside(card);
    state._normalized = normalizeConfig({
      entities: Array.from({ length: 65 }, (_, i) => `sensor.series_${i}`),
      data: { refresh_interval: 0 },
    });
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(result(1));
    for (let index = 0; index < 64; index++) await select(card, index);
    await select(card, 0);
    await select(card, 64);
    expect(state._cache.size).toBe(64);
    await select(card, 0);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(65);
    await select(card, 1);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(66);
    const oldestKey = state._seriesCacheKey(state._normalized, state._normalized.entities[3]!);
    state._cache.get(oldestKey)!.loadedAt = 0;
    state._normalized.data.refresh_interval = 60;
    await select(card, 3);
    await select(card, 2);
    await select(card, 3);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(68);
    expect(state._cache.size).toBe(64);
  });

  it("retries empty warnings with refresh disabled and retains the last successful cache entry", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-05-01T12:00:00Z"));
      const card = cardFixture();
      const state = inside(card);
      state._normalized.data.refresh_interval = 0;
      const failure = result(1, "Query failed");
      failure.buckets[0]!.value = null;
      const success = result(0, "Partial data");
      vi.mocked(fetchHeatmapBuckets)
        .mockResolvedValueOnce(failure)
        .mockResolvedValueOnce(success)
        .mockResolvedValueOnce(failure);
      await select(card, 0);
      expect(state._warning).toBe(failure.warning);
      expect(state._cache.size).toBe(0);
      // Repeated hass updates during the backoff window must not storm the provider.
      for (let i = 0; i < 10; i++) {
        await select(card, 0);
      }
      expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
      // After the 60s backoff expires, retry succeeds even with refresh_interval: 0.
      vi.advanceTimersByTime(60_000);
      await select(card, 0);
      await select(card, 0);
      expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(2);
      const cached = Array.from(state._cache.values())[0]!;
      cached.loadedAt = 0;
      state._normalized.data.refresh_interval = 1;
      await select(card, 0);
      expect(Array.from(state._cache.values())).toEqual([cached]);
      expect(cached.result).toBe(success);
      expect(cached.loadedAt).toBe(0);
      expect(state._warning).toBe(failure.warning);
      // Repeated hass updates after a stale-refresh failure also stay backed off.
      for (let i = 0; i < 10; i++) {
        await select(card, 0);
      }
      expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("caches static config-limit warnings across repeated hass updates", async () => {
    const card = cardFixture();
    const state = inside(card);
    state._normalized.data.refresh_interval = 0;
    const configLimit: ProviderResult = {
      source: "current",
      buckets: [],
      warning: "This heatmap would render 10,000 cells. Raise data.max_cells to load it.",
    };
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(configLimit);
    for (let i = 0; i < 10; i++) {
      await select(card, 0);
    }
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
    expect(state._cache.size).toBe(1);
    expect(state._warning).toBe(configLimit.warning);
  });

  it("caches empty results when the provider reported no warning", async () => {
    const card = cardFixture();
    const empty: ProviderResult = { source: "statistics", buckets: [] };
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(empty);
    await select(card, 0);
    await select(card, 0);
    expect(inside(card)._buckets).toBe(empty.buckets);
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
  });

  it("redraws localized labels on a fresh cache hit only when the language changes", async () => {
    const card = new UniversalHeatmapCard();
    card.setConfig({ entity: "sensor.a", bucket: { interval: "day" }, data: { refresh_interval: 0 } });
    card.hass = { states: {}, callWS: vi.fn(), locale: { language: "en-US" } };
    const state = inside(card);
    const { ctx } = canvasFixture(card);
    Object.defineProperty(card, "updateComplete", { value: Promise.resolve(true) });
    vi.mocked(fetchHeatmapBuckets).mockResolvedValue(result(1));
    await select(card, 0);
    state._drawHeatmap();
    expect(ctx.fillText.mock.calls.some(([label]) => label === "Mon")).toBe(true);
    ctx.fillText.mockClear();
    card.hass = { ...card.hass, locale: { language: "de_DE" } };
    state.updated(new Map([["hass", undefined]]));
    await tick();
    const monday = new Intl.DateTimeFormat("de-DE", { weekday: "short" }).format(new Date(2024, 0, 1));
    expect(ctx.fillText.mock.calls.some(([label]) => label === monday)).toBe(true);
    ctx.fillText.mockClear();
    state.updated(new Map([["hass", undefined]]));
    await tick();
    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
  });

  it("summarizes 150,000 buckets with the observed extrema and latest value", () => {
    const state = inside(cardFixture());
    const bucket = result(4).buckets[0]!;
    state._buckets = Array(150_000).fill(bucket);
    state._buckets[123] = { ...bucket, value: -9 };
    state._buckets[149_998] = { ...bucket, value: 71 };
    state._scale = buildScale([bucket], {});
    expect(state._renderSummary()).toMatchObject({ values: ["-9", "71", "4"] });
  });

  it.each([
    [0, -2, 1, 1],
    [-1, 0, 1, 1],
    [3.8, 6.1, 3, 5],
    [9, 2.2, 4, 2],
  ])("bounds grid minimums %s and %s", (min_rows, min_columns, rows, columns) => {
    const card = new UniversalHeatmapCard();
    card.setConfig({ entity: "sensor.a", grid_options: { rows: 4.9, columns: 5.7, min_rows, min_columns } });
    expect(card.getGridOptions()).toEqual({ rows: 4, columns: 5, min_rows: rows, min_columns: columns });
  });
});

describe("card geometry and resize lifecycle", () => {
  it.each([
    { interval: "hour" as const, width: 208 },
    { interval: "5minute" as const, width: 448 },
    { interval: "5minute" as const, width: 528 },
    { interval: "5minute" as const, width: 208 },
    { interval: "5minute" as const, width: 48 },
  ].flatMap((entry) => [false, true, "toggle" as const].map((values) => ({ ...entry, values }))))(
    "fits every $interval cell and final hover at width $width with values=$values",
    ({ interval, width, values }) => {
      const card = cardFixture();
      const state = inside(card);
      const { ctx, canvas } = canvasFixture(card, width);
      state._normalized = normalizeConfig({
        entity: "sensor.a", range: { start: "2026-01-01", end: "2026-01-02" },
        bucket: { interval }, tiles: { show_values: values === true, show_value_toggle: values === "toggle" },
      });
      const windows = generateBucketWindows(calculateRange(state._normalized.range), interval);
      state._buckets = windows.map((window, index) => ({ ...result(index).buckets[0]!, ...window }));
      state._scale = buildScale(state._buckets, state._normalized.scale);
      state._drawHeatmap();
      const layout = state._renderLayout!;
      expect(layout.width).toBe(width);
      expect(layout.gridX + layout.gridWidth).toBeLessThanOrEqual(layout.width);
      expect(layout.height).toBe(estimateCanvasHeight(state._normalized, width));
      expect(canvas.width).toBe(layout.width * 2);
      expect(ctx.fillRect).toHaveBeenCalledTimes(state._buckets.length);
      for (const [x, y, w, h] of ctx.fillRect.mock.calls as number[][]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x! + w!).toBeLessThanOrEqual(layout.width);
        expect(y! + h!).toBeLessThanOrEqual(layout.height);
      }
      // Axis tick anchors must also fit, including the right-aligned final tick.
      for (const [, x] of ctx.fillText.mock.calls as [string, number][]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(layout.width);
      }
      const last = state._buckets.at(-1)!;
      const x = layout.gridX + (layout.cols - 1) * (layout.cell + layout.gap) + layout.cell / 2;
      const y = layout.gridY + (layout.rows - 1) * (layout.cell + layout.gap) + layout.cell / 2;
      expect(x).toBeLessThan(layout.width);
      state._handleCanvasMove({
        currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height: layout.height }) },
        clientX: x, clientY: y,
      } as unknown as MouseEvent);
      expect(state._tooltip?.bucket).toBe(last);
    },
  );

  it("draws formatted daily values on a wide canvas", () => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx } = canvasFixture(card, 640);
    card.hass!.locale = { language: "en-US" };
    state._normalized = normalizeConfig({
      entity: "sensor.a",
      range: { start: "2026-05-01", end: "2026-05-04" },
      bucket: { interval: "day" },
      scale: { min: 0, max: 10 },
      tiles: { show_values: true },
      axes: { show: false },
    });
    const values = [1.24, 9.87, null];
    const windows = generateBucketWindows(calculateRange(state._normalized.range), "day");
    state._buckets = values.map((value, index) => ({
      ...windows[index]!, value, source: "statistics",
      quality: value === null ? "missing" : "ok",
    }));
    state._scale = buildScale(state._buckets, state._normalized.scale);

    state._drawHeatmap();

    expect(state._renderLayout!.cell).toBeGreaterThanOrEqual(9);
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(["1.2", "9.9"]);
    expect(ctx.strokeText.mock.calls).toEqual(ctx.fillText.mock.calls);
  });

  it("binds the dropdown value on selection and programmatic reset", () => {
    const state = inside(cardFixture());
    state._normalized.navigation.mode = "dropdown";
    for (const index of [0, 1, 0]) {
      state._activeIndex = index;
      const template = state._renderNavigation();
      const part = template.strings.findIndex((text) => text.endsWith(".value="));
      expect(template.values[part]).toBe(String(index));
    }
  });

  it("fits a bounded grid continuously down to one pixel per row", () => {
    const card = cardFixture();
    const state = inside(card);
    canvasFixture(card);
    state._buckets = Array.from({ length: 24 }, (_, day) => ({
      ...result(day).buckets[0]!, start: new Date(2026, 0, day + 1),
    }));
    let previousCell = 1;
    for (let height = 18 + 24; height <= 320; height++) {
      const layout = state._calculateLayout(640, height);
      expect(layout.height).toBeLessThanOrEqual(height);
      expect(layout.cell).toBeGreaterThanOrEqual(previousCell);
      expect(layout.gap).toBeLessThanOrEqual(layout.cell);
      previousCell = layout.cell;
    }
    expect(previousCell).toBeGreaterThan(7);
    expect(state._calculateLayout(640, 42)).toMatchObject({ rows: 24, cell: 1, gap: 0, height: 42 });
  });

  it("uses the available section height even when the canvas budget is below 120 pixels", () => {
    const card = cardFixture();
    card.setConfig({ entity: "sensor.a", bucket: { interval: "hour" }, grid_options: { rows: 3 } });
    const state = inside(card);
    canvasFixture(card);
    state._buckets = Array.from({ length: 24 }, (_, day) => ({
      ...result(day).buckets[0]!, start: new Date(2026, 0, 1 + day),
    }));
    state._drawHeatmap();
    const budget = sectionSpanHeight(3) - estimateCardChromeHeight(state._normalized);
    expect(state._renderLayout!.height).toBeLessThanOrEqual(budget);
    expect(state._renderLayout!.height).toBeGreaterThanOrEqual(24);
  });

  it("allocates only the daily grid width and maps hover into the tight canvas", () => {
    const card = cardFixture();
    const state = inside(card);
    const { canvas } = canvasFixture(card, 3840);
    state._normalized.bucket.interval = "day";
    state._buckets = [result(1).buckets[0]!];
    state._drawHeatmap();
    const layout = state._renderLayout!;
    const width = canvas.width / 2;
    expect(width).toBeGreaterThanOrEqual(layout.gridX + layout.gridWidth);
    expect(width).toBeLessThanOrEqual(260);
    const col = (state._buckets[0]!.start.getDay() + 6) % 7;
    state._handleCanvasMove({
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height: layout.height }) },
      clientX: layout.gridX + col * (layout.cell + layout.gap) + layout.cell / 2,
      clientY: layout.gridY + layout.cell / 2,
    } as unknown as MouseEvent);
    expect(state._tooltip?.bucket).toBe(state._buckets[0]);
    expect(state._tooltip?.x).toBe(width - 220);
  });

  it.each([{ days: 1, dpr: 64 }, { days: 60, dpr: 8 }, { days: 800, dpr: 1 }])(
    "preserves the logical grid when limiting the backing store for $days days at DPR $dpr", ({ days, dpr }) => {
      vi.stubGlobal("window", { devicePixelRatio: dpr });
      const card = cardFixture();
      const state = inside(card);
      const { ctx, canvas } = canvasFixture(card, 3840);
      state._normalized.axes.show = false;
      state._buckets = Array.from({ length: days }, (_, day) => ({
        ...result(day).buckets[0]!, start: new Date(2026, 0, 1 + day),
      }));
      state._drawHeatmap();
      const { height } = state._renderLayout!;
      const width = parseFloat((canvas.style as CSSStyleDeclaration).width);
      expect(canvas.height).toBeLessThanOrEqual(16384);
      expect(canvas.width).toBeLessThanOrEqual(16384);
      expect(canvas.width * canvas.height).toBeLessThanOrEqual(16_777_216);
      expect(canvas.width).toBeGreaterThan(0);
      expect(canvas.height).toBeGreaterThan(0);
      expect(ctx.setTransform).toHaveBeenLastCalledWith(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      expect(ctx.fillRect).toHaveBeenCalledTimes(days);
    },
  );

  it("clears tooltips in both gaps and keeps them within narrow canvases", () => {
    const card = cardFixture();
    const state = inside(card);
    canvasFixture(card, 190);
    state._buckets.push({ ...result(1).buckets[0]!, start: new Date(2026, 0, 2) });
    state._drawHeatmap();
    const { gridX, gridY, cell, gap, height } = state._renderLayout!;
    expect(gap).toBeGreaterThan(0);
    const move = (x: number, y: number) => state._handleCanvasMove({
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 190, height }) },
      clientX: gridX + x, clientY: gridY + y,
    } as unknown as MouseEvent);
    for (const [x, y] of [[cell, 1], [1, cell]] as const) {
      move(1, 1);
      expect(state._tooltip?.x).toBe(0);
      move(x, y);
      expect(state._tooltip).toBeUndefined();
    }
    move(cell + gap, 1);
    expect(state._tooltip?.bucket).toBe(state._buckets[1]);
  });

  it("retains distinct narrow fall-back cells and offset-disambiguated hover targets", () => {
    withTimeZone("America/New_York", () => {
      const card = cardFixture();
      const state = inside(card);
      const { ctx } = canvasFixture(card, 208);
      const start = new Date("2026-11-01T04:00:00Z").getTime();
      state._buckets = Array.from({ length: 25 }, (_, index) => ({
        ...result(index).buckets[0]!,
        start: new Date(start + index * 3_600_000), end: new Date(start + (index + 1) * 3_600_000),
      }));
      state._drawHeatmap();
      const layout = state._renderLayout!;
      expect(layout.rows).toBe(1);
      expect(ctx.fillRect).toHaveBeenCalledTimes(25);
      for (const [slot, offset] of ["UTC-04:00", "UTC-05:00"].entries()) {
        state._handleCanvasMove({
          currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 208, height: layout.height }) },
          clientX: layout.gridX + layout.cell + layout.gap + (slot + 0.5) * layout.cell / 2,
          clientY: layout.gridY + layout.cell / 2,
        } as unknown as MouseEvent);
        expect(state._tooltip?.bucket).toBe(state._buckets[slot + 1]);
        expect(state._tooltip?.label).toContain(offset);
      }
    });
  });

  it("adds offsets only to repeated five-minute starts in the displayed grid", () => {
    withTimeZone("America/New_York", () => {
      const card = cardFixture();
      const state = inside(card);
      canvasFixture(card);
      state._normalized.bucket.interval = "5minute";
      // Only 01:30 and 01:35 occur on both sides of the transition in this range.
      const windows = generateBucketWindows({
        start: new Date("2026-11-01T05:30:00Z"), end: new Date("2026-11-01T06:40:00Z"),
      }, "5minute");
      state._buckets = windows.map((window, index) => ({ ...result(index).buckets[0]!, ...window }));
      state._drawHeatmap();
      const layout = state._renderLayout!;
      const hover = (index: number) => {
        state._handleCanvasMove({
          currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: layout.width, height: layout.height }) },
          clientX: layout.gridX + index * (layout.cell + layout.gap) + layout.cell / 2,
          clientY: layout.gridY + layout.cell / 2,
        } as unknown as MouseEvent);
        expect(state._tooltip?.bucket).toBe(state._buckets[index]);
        return state._tooltip!.label;
      };
      expect(hover(0)).toContain("UTC-04:00");
      expect(hover(12)).toContain("UTC-05:00");
      expect(hover(2)).not.toContain("UTC");
      expect(hover(6)).not.toContain("UTC");
    });
  });

  it("keeps carried markers inside tiny cells with axes hidden", () => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx } = canvasFixture(card, 48);
    state._normalized.bucket.interval = "5minute";
    state._normalized.axes.show = false;
    state._buckets = Array.from({ length: 48 }, () => ({ ...result(1).buckets[0]!, quality: "carried" }));
    state._drawHeatmap();
    const layout = state._renderLayout!;
    expect(layout.cell).toBe(1);
    expect(layout.gap).toBe(0);
    for (const [x, y, w, h] of ctx.fillRect.mock.calls as number[][]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x! + w!).toBeLessThanOrEqual(layout.width);
      expect(y! + h!).toBeLessThanOrEqual(layout.height);
    }
  });

  it("retains the tooltip when both the bucket and rounded position are unchanged", () => {
    const card = cardFixture();
    canvasFixture(card);
    const state = inside(card);
    state._drawHeatmap();
    const layout = state._renderLayout!;
    const event = {
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: layout.width, height: layout.height }) },
      clientX: layout.gridX + 1, clientY: layout.gridY + 1,
    };
    state._handleCanvasMove(event as unknown as MouseEvent);
    const tooltip = state._tooltip;
    expect(tooltip?.bucket).toBe(state._buckets[0]);
    state._handleCanvasMove({ ...event, clientX: event.clientX + 0.2 } as unknown as MouseEvent);
    expect(state._tooltip).toBe(tooltip);
  });

  it("anchors first, middle and final hourly ticks to the named column", () => {
    const card = cardFixture();
    const { ctx } = canvasFixture(card);
    inside(card)._drawHeatmap();
    const layout = inside(card)._renderLayout!;
    const labels = ctx.fillText.mock.calls.slice(0, 5);
    const expected = [0, 6, 12, 18, 23].map((col, index) =>
      layout.gridX + col * (layout.cell + layout.gap) + (index === 0 ? 0 : index === 4 ? layout.cell : layout.cell / 2));
    expect(labels.map((call) => call[1])).toEqual(expected);
  });

  it("observes connection, redraws shrink/grow once, ignores equal integer widths, and disconnects/reconnects", () => {
    const observers: Array<{ notify: () => void; observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }> = [];
    vi.stubGlobal("ResizeObserver", class {
      observe = vi.fn(); disconnect = vi.fn();
      constructor(notify: () => void) { observers.push({ notify, observe: this.observe, disconnect: this.disconnect }); }
    });
    vi.spyOn(LitElement.prototype, "connectedCallback").mockImplementation(() => {});
    vi.spyOn(LitElement.prototype, "disconnectedCallback").mockImplementation(() => {});
    const card = cardFixture();
    card.hass = undefined; // Keep this test independent of data loading.
    const state = inside(card);
    const { wrap } = canvasFixture(card);
    const draw = vi.spyOn(state, "_drawHeatmap");
    card.connectedCallback();
    expect(observers).toHaveLength(1);
    expect(observers[0]!.observe).toHaveBeenCalledWith(card);
    observers[0]!.notify();
    expect(draw).not.toHaveBeenCalled(); // No layout yet.
    state._drawHeatmap();
    wrap.clientWidth = 360;
    observers[0]!.notify();
    expect(state._renderLayout?.width).toBe(360);
    expect(draw).toHaveBeenCalledTimes(2);
    observers[0]!.notify();
    wrap.clientWidth = 360.9;
    observers[0]!.notify();
    expect(draw).toHaveBeenCalledTimes(2);
    wrap.clientWidth = 900;
    observers[0]!.notify();
    expect(state._renderLayout?.width).toBe(900);
    expect(draw).toHaveBeenCalledTimes(3);
    card.disconnectedCallback();
    expect(observers[0]!.disconnect).toHaveBeenCalledTimes(1);
    card.connectedCallback();
    expect(observers).toHaveLength(2);
    expect(observers[1]!.observe).toHaveBeenCalledWith(card);
    card.disconnectedCallback();
  });

  it.each([["de_DE", "de-DE"], ["bad language", undefined]])("draws hourly axis and tile labels with locale %j", (language, expected) => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx } = canvasFixture(card, 1000);
    state._normalized.tiles.show_values = true;
    card.hass = { ...card.hass!, locale: { language: expected } };
    state._drawHeatmap();
    const labels = ctx.fillText.mock.calls.map(([label]) => label);
    expect(ctx.strokeText).toHaveBeenCalled();
    ctx.fillText.mockClear();
    card.hass = { ...card.hass, locale: { language } };
    state._drawHeatmap();
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual(labels);
  });

  it("preserves a hidden bitmap and draws pending changes when the same width returns", () => {
    let notify!: () => void;
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: () => void) { notify = callback; }
      observe() {}
    });
    const card = cardFixture();
    const state = inside(card);
    const { wrap, canvas, ctx } = canvasFixture(card, 0);
    state._setupResizeObserver();
    state._drawHeatmap();
    expect(canvas.width).toBe(0);
    wrap.clientWidth = 340;
    notify();
    expect(canvas.width).toBe(680);
    ctx.clearRect.mockClear();
    const draw = vi.spyOn(state, "_drawHeatmap");
    wrap.clientWidth = 0;
    notify();
    expect(draw).not.toHaveBeenCalled();
    state._drawHeatmap();
    expect(canvas.width).toBe(680);
    expect(ctx.clearRect).not.toHaveBeenCalled();
    wrap.clientWidth = 340;
    notify();
    notify();
    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
  });

  it("gracefully connects without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.spyOn(LitElement.prototype, "connectedCallback").mockImplementation(() => {});
    vi.spyOn(LitElement.prototype, "disconnectedCallback").mockImplementation(() => {});
    const card = cardFixture();
    card.hass = undefined;
    expect(() => card.connectedCallback()).not.toThrow();
    expect(() => card.disconnectedCallback()).not.toThrow();
  });

  it.each([0.5, 1, 2])("keeps hit testing accurate at CSS scale %s before redraw", (factor) => {
    const card = cardFixture();
    canvasFixture(card);
    const state = inside(card);
    state._drawHeatmap();
    const layout = state._renderLayout!;
    const logicalX = layout.gridX + 20 * (layout.cell + layout.gap) + layout.cell / 2;
    const logicalY = layout.gridY + layout.cell / 2;
    state._handleCanvasMove({
      currentTarget: { getBoundingClientRect: () => ({ left: 10, top: 20, width: layout.width * factor, height: layout.height * factor }) },
      clientX: 10 + logicalX * factor, clientY: 20 + logicalY * factor,
    } as unknown as MouseEvent);
    expect(state._tooltip?.bucket).toBe(state._buckets[20]);
    expect(state._tooltip?.x).toBe(Math.max(0, Math.min(logicalX * factor + 12, layout.width * factor - 220)));
  });

  it("places daily tooltips relative to the canvas wrapper width when the canvas shrinks tightly", () => {
    const card = cardFixture();
    const state = inside(card);
    const { wrap } = canvasFixture(card, 640);
    state._normalized = normalizeConfig({
      entity: "sensor.a",
      range: { start: "2026-05-04", end: "2026-05-11" },
      bucket: { interval: "day" },
    });
    const windows = generateBucketWindows(calculateRange(state._normalized.range), "day");
    state._buckets = windows.map((window, index) => ({ ...result(index).buckets[0]!, ...window }));
    state._scale = buildScale(state._buckets, state._normalized.scale);
    state._drawHeatmap();
    const layout = state._renderLayout!;
    expect(layout.canvasWidth).toBeLessThan(300);
    const pointerX = layout.gridX + 6 * (layout.cell + layout.gap) + layout.cell / 2;
    const pointerY = layout.gridY + layout.cell / 2;
    state._handleCanvasMove({
      currentTarget: {
        parentElement: wrap,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: layout.canvasWidth, height: layout.height }),
      },
      clientX: pointerX,
      clientY: pointerY,
    } as unknown as MouseEvent);
    expect(state._tooltip?.bucket).toBe(state._buckets[6]);
    expect(state._tooltip?.x).toBe(pointerX + 12);
  });

  it("keeps bounded canvas clipping separate from the tooltip container", () => {
    const styles = String(UniversalHeatmapCard.styles);
    expect(styles).toMatch(/\.grid-bound\s+\.canvas-wrap\s*\{[^}]*overflow:\s*visible/);
    expect(styles).toMatch(/\.grid-bound\s+\.canvas-clip\s*\{[^}]*overflow:\s*hidden/);
  });
});

describe("rendered state and color inputs", () => {
  it("formats only own state entries for the active entity and editor names", () => {
    const card = cardFixture();
    const entity = "sensor.a";
    const sample = { entity_id: entity, state: "1", attributes: {} };
    const states = Object.create({ [entity]: sample });
    const formatEntityState = vi.fn(() => "1");
    const formatEntityName = vi.fn(() => "Sample");
    card.hass = { states, callWS: vi.fn(), formatEntityState, formatEntityName };
    const Editor = customElements.get("universal-heatmap-card-editor")!;
    const editor = new Editor() as HTMLElement & {
      hass: HomeAssistant;
      _defaultEntityName(id: string): string;
    };
    editor.hass = card.hass;

    inside(card).render();
    expect(formatEntityState).not.toHaveBeenCalled();
    for (const id of [entity, "constructor", "toString", "__proto__"]) {
      expect(editor._defaultEntityName(id)).toBe(id);
    }
    expect(formatEntityName).not.toHaveBeenCalled();

    states[entity] = sample;
    inside(card).render();
    expect(formatEntityState).toHaveBeenCalledWith(sample);
    expect(editor._defaultEntityName(entity)).toBe("Sample");
  });

  it("draws canonical cell colors and limits missing opacity to its cell", () => {
    const card = cardFixture();
    const state = inside(card);
    const { ctx } = canvasFixture(card);
    state._buckets[0]!.value = null;
    state._scale!.stops = [{ value: 0, color: "gray" }];
    const fills: Array<[string, number]> = [];
    ctx.fillRect.mockImplementation(() => fills.push([ctx.fillStyle, ctx.globalAlpha]));
    state._drawHeatmap();
    expect(fills[0]).toEqual(["#7f7f7f", 0.22]);
    expect(fills[1]).toEqual(["#999999", 1]);
  });
});

it("displays the cell limit warning with an empty grid on load and cache hit", async () => {
  const card = cardFixture();
  const state = inside(card);
  const { ctx } = canvasFixture(card);
  const warning = "This heatmap exceeds data.max_cells.";
  vi.mocked(fetchHeatmapBuckets).mockResolvedValue({ source: "current", buckets: [], warning });
  for (let load = 0; load < 2; load++) {
    await select(card, 0);
    state._drawHeatmap();
    expect(state._warning).toBe(warning);
    expect(state._buckets).toEqual([]);
    expect(state._renderLayout).toBeUndefined();
    expect(state._placement).toBeUndefined();
    expect(state._renderLegend()).toBe(nothing);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  }
  expect(fetchHeatmapBuckets).toHaveBeenCalledTimes(1);
});

describe("editor and card title", () => {
  it.each(["", "   "])("renders the active alias for a blank title %j", (title) => {
    class RenderableCard extends UniversalHeatmapCard {
      headerTemplate() { return this.render(); }
    }
    const card = new RenderableCard();
    card.setConfig({ title, entities: [{ entity: "sensor.one", name: "Kitchen" }] });
    expect(card.headerTemplate().values).toContain("Kitchen");
  });

  it("passes form clears through the registered custom editor", () => {
    vi.stubGlobal("document", {
      createElement(tag: string) { return new (customElements.get(tag)!)(); },
    });
    const editor = UniversalHeatmapCard.getConfigElement() as HTMLElement & {
      setConfig(config: HeatmapCardConfig): void;
      _handleValueChanged(event: CustomEvent): void;
    };
    expect(UniversalHeatmapCard).not.toHaveProperty("getConfigForm");
    editor.setConfig({ entity: "sensor.one", title: "Old", data: { raw_history_hours: 48 } });
    const dispatch = vi.spyOn(editor, "dispatchEvent");
    editor._handleValueChanged(new CustomEvent("value-changed", {
      detail: { value: { entities: ["sensor.one"], data: { provider: "history" } } },
    }));
    const event = dispatch.mock.calls[0]?.[0] as CustomEvent;
    expect(event.type).toBe("config-changed");
    expect(event.detail.config).toEqual({
      entities: ["sensor.one"], data: { provider: "history", raw_history_hours: 48 },
    });
  });
});
