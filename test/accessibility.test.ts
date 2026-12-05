import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import "lit";
import type { TemplateResult } from "lit";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.stubGlobal("window", { devicePixelRatio: 1 });
const { UniversalHeatmapCard } = await import("../src/card");

const cardSource = readFileSync(resolve(import.meta.dirname, "../src/card.ts"), "utf8");
const readme = readFileSync(resolve(import.meta.dirname, "../README.md"), "utf8");

type Card = InstanceType<typeof UniversalHeatmapCard>;

interface AccessibilityInternals {
  _activeIndex: number;
  _heatmapDescription(title: string): string;
  _renderNavigation(): TemplateResult;
  _handleSelectChange(event: Event): void;
  _handleCanvasKeyDown(event: KeyboardEvent): void;
  _toggleTileValues(event: Event): void;
  render(): TemplateResult;
}

const inside = (card: Card) => card as unknown as AccessibilityInternals;

function findTemplateValueAfter(template: TemplateResult, marker: string): unknown {
  const index = template.strings.findIndex((part) => part.includes(marker));
  if (index >= 0) {
    return template.values[index];
  }
  for (const value of template.values) {
    if (value && typeof value === "object" && "strings" in value && "values" in value) {
      const nested = findTemplateValueAfter(value as TemplateResult, marker);
      if (nested !== undefined) {
        return nested;
      }
    }
  }
  return undefined;
}

function collectTemplateMarkup(template: TemplateResult): string {
  const parts: string[] = [];
  for (let i = 0; i < template.strings.length; i += 1) {
    parts.push(template.strings[i] ?? "");
    const value = template.values[i];
    if (value && typeof value === "object" && "strings" in value && "values" in value) {
      parts.push(collectTemplateMarkup(value as TemplateResult));
    }
  }
  return parts.join("");
}

describe("card accessibility affordances", () => {
  it("exposes the canvas as a keyboard-focusable heatmap image", () => {
    expect(cardSource).toContain('role="img"');
    expect(cardSource).toContain('tabindex="0"');
    expect(cardSource).toContain("aria-label=${this._heatmapDescription(title)}");
    expect(cardSource).toContain("@keydown=${this._handleCanvasKeyDown}");
  });

  it("exposes status and entity navigation state to assistive tech", () => {
    expect(cardSource).toContain('role="status"');
    expect(cardSource).toContain('role="alert"');
    expect(cardSource).toContain("aria-pressed=");
  });

  it("uses the 4-hour strip model for visible labels, tooltips, and aria wording", () => {
    expect(cardSource).toContain('from "./time-labels"');
    expect(cardSource).toContain("return formatBucketDate(");
    expect(cardSource).toContain("return fiveMinuteElapsedTicks()");
    expect(cardSource).toContain("rowLabelWidthForInterval(interval)");
    expect(cardSource).toContain("layout.gridX - 12");
    expect(cardSource).toContain("axisLabelsForInterval(this._normalized?.bucket.interval).x");
    expect(cardSource).toContain("axisLabelsForInterval(this._normalized?.bucket.interval).y");
    expect(cardSource).toContain("return formatRowStart(");
  });

  it("documents local date-only ranges and native 5-minute strips", () => {
    expect(readme).toContain("Exact `YYYY-MM-DD` start/end values are interpreted as local midnight");
    expect(readme).toContain("native 5-minute buckets in 48-column, 4-hour rows");
    expect(readme).toContain("tooltips include local hours and minutes");
  });
});

describe("rendered card accessibility", () => {
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  function createConfiguredCard() {
    const card = new UniversalHeatmapCard();
    card.setConfig({
      title: "Room temperature",
      entities: ["sensor.indoor", "sensor.outdoor"],
      bucket: { interval: "day", value: "max" },
      navigation: { mode: "dropdown" },
      tiles: { show_value_toggle: true },
    });
    return card;
  }

  it("labels the entity dropdown and describes the configured heatmap", () => {
    const card = createConfiguredCard();
    const internals = inside(card);
    const navMarkup = collectTemplateMarkup(internals._renderNavigation());
    expect(navMarkup).toContain('<select aria-label="Select entity"');
    expect(internals._heatmapDescription("Room temperature")).toBe(
      "Room temperature heatmap. X axis day of week, Y axis week row, color peak value. Press Enter to open entity details.",
    );
    const rendered = internals.render();
    expect(findTemplateValueAfter(rendered, 'role="img"')).toBe(
      "Room temperature heatmap. X axis day of week, Y axis week row, color peak value. Press Enter to open entity details.",
    );
  });

  it.each(["Enter", " "])("opens the selected entity from the canvas with %j", (key) => {
    const card = createConfiguredCard();
    const internals = inside(card);
    internals._handleSelectChange({ target: { value: "1" } } as unknown as Event);
    expect(internals._activeIndex).toBe(1);

    const dispatched: Event[] = [];
    card.dispatchEvent = vi.fn((event: Event) => {
      dispatched.push(event);
      return true;
    });

    const ignoredPrevent = vi.fn();
    internals._handleCanvasKeyDown({
      key: "ArrowRight",
      preventDefault: ignoredPrevent,
    } as unknown as KeyboardEvent);
    expect(ignoredPrevent).not.toHaveBeenCalled();
    expect(dispatched).toHaveLength(0);

    const activationPrevent = vi.fn();
    internals._handleCanvasKeyDown({
      key,
      preventDefault: activationPrevent,
    } as unknown as KeyboardEvent);
    expect(activationPrevent).toHaveBeenCalledTimes(1);
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]).toMatchObject({
      type: "hass-more-info",
      bubbles: true,
      composed: true,
      detail: { entityId: "sensor.outdoor" },
    });
  });

  it("updates the pressed state each time the tile value button is activated", () => {
    const card = createConfiguredCard();
    const internals = inside(card);
    const stopPropagation = vi.fn();
    const clickEvent = { stopPropagation } as unknown as Event;

    expect(findTemplateValueAfter(internals.render(), 'aria-label="Toggle cell values"')).toBe(
      "false",
    );
    internals._toggleTileValues(clickEvent);
    expect(findTemplateValueAfter(internals.render(), 'aria-label="Toggle cell values"')).toBe(
      "true",
    );
    internals._toggleTileValues(clickEvent);
    expect(findTemplateValueAfter(internals.render(), 'aria-label="Toggle cell values"')).toBe(
      "false",
    );
    expect(stopPropagation).toHaveBeenCalledTimes(2);
  });
});
