import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { getEntityState, normalizeConfig } from "./config";
import { cellValueFontSize, cellValueFractionDigits } from "./cell-values";
import { fetchHeatmapBuckets } from "./data/provider";
import { heatmapRequestQueueState, scheduleHeatmapRequest } from "./data/request-queue";
import { debugLog, debugNow, isDebugEnabled, roundMs } from "./debug";
import {
  buildEditorFormConfig,
  editorEntityEntries,
  editorFormData,
  mergeEditorForm,
  updateEditorEntityName,
} from "./editor-form";
import {
  canvasWidthForContainer,
  columnsForInterval,
  estimateCardChromeHeight,
  estimateMasonryCardSize,
  fitCanvasColumns,
  gridCellsAt,
  placeBucketsOnGrid,
  rowLabelWidthForInterval,
  utcOffsetLabel,
  type GridCell,
  type GridPlacement,
  estimateSectionGridRows,
  sectionSpanHeight,
  SECTION_DEFAULT_COLUMNS,
  SECTION_MIN_COLUMNS,
  SECTION_MIN_ROWS,
} from "./layout";
import { numberFormat } from "./locale";
import { buildScale, formatValue, legendGradient, resolveCellColor } from "./scale";
import {
  axisLabelsForInterval,
  fiveMinuteElapsedTicks,
  formatBucketDate,
  formatHourTick,
  formatRowStart,
  monthTickLabels,
  weekdayTickLabels,
} from "./time-labels";
import {
  CARD_NAME,
  CARD_TAG,
  CARD_VERSION,
  type BucketInterval,
  type BucketValue,
  type HassEntity,
  type HeatmapCardConfig,
  type HeatmapRenderLayout,
  type HomeAssistant,
  type NormalizedConfig,
  type ProviderResult,
  type ScaleModel,
  type TooltipState,
} from "./types";

const EDITOR_TAG = `${CARD_TAG}-editor`;

const MAX_CACHE_ENTRIES = 64;
const TRANSIENT_WARNING_BACKOFF_MS = 60_000;
const MAX_CANVAS_DIMENSION = 16_384;
const MAX_CANVAS_PIXELS = 16_777_216;
const TOOLTIP_WIDTH = 220;

interface WarningBackoffEntry extends CachedSeries {
  retryAfter: number;
}

interface CachedSeries {
  result: ProviderResult;
  scale?: ScaleModel;
  loadedAt: number;
}

class StaleHeatmapLoadError extends Error {
  constructor() {
    super("Stale heatmap load skipped.");
  }
}

export class UniversalHeatmapCard extends LitElement {
  static override properties = {
    hass: { attribute: false, noAccessor: true },
    _activeIndex: { state: true },
    _buckets: { state: true },
    _error: { state: true },
    _loading: { state: true },
    _config: { state: true, hasChanged: () => true },
    _tileValuesOverride: { state: true },
    _tooltip: { state: true },
    _warning: { state: true },
  };

  private _hass?: HomeAssistant;

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  set hass(next: HomeAssistant | undefined) {
    const previous = this._hass;
    this._hass = next;
    if (previous === next) return;
    const config = this._normalized;
    const cached = this._displayedSeriesKey ? this._cache.get(this._displayedSeriesKey) : undefined;
    const backoff = this._displayedSeriesKey ? this._warningBackoff.get(this._displayedSeriesKey) : undefined;
    const freshOrBackedOff =
      (cached !== undefined && this._isCacheFresh(cached, config?.data.refresh_interval ?? 0)) ||
      (backoff !== undefined && Date.now() < backoff.retryAfter);
    if (
      !config || !previous || !next ||
      previous.locale !== next.locale ||
      previous.formatEntityState !== next.formatEntityState ||
      previous.formatEntityName !== next.formatEntityName ||
      config.entities.some(({ entity }) => getEntityState(previous, entity) !== getEntityState(next, entity)) ||
      (!this._inFlightKey && !freshOrBackedOff && !this._deferredLoadPending && !this._disconnected)
    ) {
      this.requestUpdate("hass", previous);
    }
  }

  private _config?: HeatmapCardConfig;
  private _normalized?: NormalizedConfig;
  private _activeIndex = 0;
  private _buckets: BucketValue[] = [];
  private _scale?: ScaleModel;
  private _displayedSeriesKey?: string;
  private _loading = false;
  private _error?: string;
  private _warning?: string;
  private _tooltip?: TooltipState;
  private _tileValuesOverride?: boolean;
  private _cache = new Map<string, CachedSeries>();
  private _warningBackoff = new Map<string, WarningBackoffEntry>();
  private _debug = false;
  private _disconnected = false;
  private _deferredLoadPending = false;
  private _inFlightKey?: string;
  private _visibleForLoad = typeof globalThis.IntersectionObserver === "undefined";
  private _visibilityObserver?: IntersectionObserver;
  private _resizeObserver?: ResizeObserver;
  private _loadSeq = 0;
  private _renderLayout?: HeatmapRenderLayout;
  private _placement?: GridPlacement;
  private _placementKey?: {
    buckets: BucketValue[];
    length: number;
    firstStart?: Date;
    lastStart?: Date;
    interval: BucketInterval;
    cols: number;
  };
  private _drawPendingForWidth = false;
  private _lastDrawnLocale?: string;
  private _summary?: { buckets: BucketValue[]; scale: ScaleModel; locale?: string; template: ReturnType<typeof html> };
  private _legend?: { scale: ScaleModel; gradient: string };
  private _tooltipLocale?: string;
  private _cellFormatCache = new Map<string, Intl.NumberFormat>();

  setConfig(config: HeatmapCardConfig): void {
    // Home Assistant expects invalid configs to throw synchronously and may ask
    // for grid dimensions before Lit runs its first update.
    let normalized = normalizeConfig(config, this.hass, this._activeIndex);
    const previousEntity = this._normalized?.entities[this._activeIndex]?.entity;
    const resolvedIndex = this._resolveActiveIndex(normalized, previousEntity);
    if (resolvedIndex !== this._activeIndex) {
      // Preset inference follows the selected entity when the list is reordered.
      normalized = normalizeConfig(config, this.hass, resolvedIndex);
    }

    this._config = config;
    this._normalized = normalized;
    this._activeIndex = resolvedIndex;
    this._debug = isDebugEnabled(config);
    this._warningBackoff.clear();
    this._tileValuesOverride = undefined;
    this._tooltip = undefined;
    debugLog(this._debug, "config applied", () => ({
      entityCount: normalized.entities.length,
      bucket: normalized.bucket,
      range: normalized.range,
      boundToGrid: normalized.layout.bound_to_grid,
      refreshInterval: normalized.data.refresh_interval,
      deferUntilVisible: normalized.data.defer_until_visible,
      maxConcurrentRequests: normalized.data.max_concurrent_requests,
    }));
    if (this.hass) {
      this._requestActiveSeriesLoad();
    } else if (this._inFlightKey) {
      // There is no replacement load to revoke the previous configuration.
      this._loadSeq += 1;
      this._inFlightKey = undefined;
      this._loading = false;
    }
  }

  getCardSize(): number {
    return this._estimatedMasonryRows();
  }

  getGridOptions(): Record<string, number> {
    const explicitRows = this._config?.grid_options?.rows;
    const explicitColumns = this._config?.grid_options?.columns;
    const rows =
      typeof explicitRows === "number" && Number.isFinite(explicitRows)
        ? Math.max(1, Math.floor(explicitRows))
        : this._estimatedGridRows();
    const columns =
      typeof explicitColumns === "number" && Number.isFinite(explicitColumns)
        ? Math.max(1, Math.floor(explicitColumns))
        : SECTION_DEFAULT_COLUMNS;
    const explicitMinRows = this._config?.grid_options?.min_rows;
    const explicitMinColumns = this._config?.grid_options?.min_columns;

    return {
      rows,
      columns,
      min_rows:
        typeof explicitMinRows === "number" && Number.isFinite(explicitMinRows)
          ? Math.max(1, Math.min(Math.floor(explicitMinRows), rows))
          : Math.min(SECTION_MIN_ROWS, rows),
      min_columns:
        typeof explicitMinColumns === "number" && Number.isFinite(explicitMinColumns)
          ? Math.max(1, Math.min(Math.floor(explicitMinColumns), columns))
          : Math.min(SECTION_MIN_COLUMNS, columns),
    };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._disconnected = false;
    this._setupVisibilityObserver();
    this._setupResizeObserver();
    this._requestActiveSeriesLoad();
  }

  override disconnectedCallback(): void {
    this._disconnected = true;
    this._loadSeq += 1;
    this._inFlightKey = undefined;
    this._loading = false;
    this._deferredLoadPending = false;
    this._visibleForLoad = false;
    this._visibilityObserver?.disconnect();
    this._visibilityObserver = undefined;
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    super.disconnectedCallback();
  }

  static getStubConfig(): HeatmapCardConfig {
    return {
      entity: "sensor.example_temperature",
      range: { days: 30 },
      bucket: { interval: "day", value: "mean" },
      scale: { preset: "temperature" },
    };
  }

  // The custom editor owns alias inputs and preserves YAML options on form changes.
  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TAG);
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this._config && (changed.has("hass") || changed.has("_activeIndex"))) {
      this._normalized = normalizeConfig(this._config, this.hass, this._activeIndex);
      this._requestActiveSeriesLoad();
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (
      changed.has("_config") ||
      changed.has("_buckets") ||
      changed.has("_loading") ||
      changed.has("_tileValuesOverride") ||
      changed.has("_warning") ||
      (changed.has("hass") &&
        this._lastDrawnLocale !== undefined &&
        this._lastDrawnLocale !== (this.hass?.locale?.language ?? ""))
    ) {
      void this.updateComplete.then(() => this._drawHeatmap());
    }
  }

  protected override render() {
    if (!this._normalized) {
      return html`<ha-card><div class="empty">Configure ${CARD_NAME}</div></ha-card>`;
    }

    const activeEntity = this._normalized.entities[this._activeIndex];
    const stateObj = getEntityState(this.hass, activeEntity?.entity);
    const title = this._normalized.title ?? activeEntity?.name ?? CARD_NAME;
    const cardClass = this._shouldBoundToGrid() ? "grid-bound" : "";
    const emptyGrid = this._hasEmptyWarning();

    return html`
      <ha-card class=${cardClass}>
        <div class="header">
          <div>
            <div class="title">${title}</div>
            ${activeEntity
              ? html`<div class="subtitle">${activeEntity.entity}</div>`
              : nothing}
          </div>
          <div class="header-actions">
            ${this._normalized.tiles.show_value_toggle
              ? html`
                  <button
                    type="button"
                    class=${`tile-value-toggle ${this._showTileValues() ? "active" : ""}`}
                    title="Toggle cell values"
                    aria-label="Toggle cell values"
                    aria-pressed=${this._showTileValues() ? "true" : "false"}
                    @click=${this._toggleTileValues}
                  >
                    123
                  </button>
                `
              : nothing}
            ${stateObj
              ? html`<div class="state-chip">${this._formatEntityState(stateObj)}</div>`
              : nothing}
          </div>
        </div>

        ${this._renderNavigation()}

        <div class="body">
          ${this._loading
            ? html`<div class="status" role="status">Loading heatmap...</div>`
            : nothing}
          ${this._error
            ? html`<div class="status error" role="alert" title=${this._error}>${this._error}</div>`
            : nothing}
          ${this._warning
            ? html`<div class="status warning" ?data-empty-grid=${emptyGrid} role="status" title=${this._warning}>${this._warning}</div>`
            : nothing}
          ${!emptyGrid && this._normalized.axes.show_key ? this._renderAxisKey() : nothing}
          <div class="canvas-wrap" ?hidden=${emptyGrid}>
            <div class="canvas-clip">
              <canvas
                role="img"
                tabindex="0"
                aria-label=${this._heatmapDescription(title)}
                @mousemove=${this._handleCanvasMove}
                @mouseleave=${this._clearTooltip}
                @keydown=${this._handleCanvasKeyDown}
                @click=${this._handleCanvasClick}
              ></canvas>
            </div>
            ${this._tooltip && this._normalized.tooltip.show
              ? html`<div
                  class="tooltip"
                  style=${`left:${this._tooltip.x}px;top:${this._tooltip.y}px`}
                >
                  ${this._tooltip.label}
                </div>`
              : nothing}
          </div>
          ${this._renderSummary()}
          ${this._normalized.legend.show && this._scale ? this._renderLegend() : nothing}
        </div>
      </ha-card>
    `;
  }

  private _renderNavigation() {
    const config = this._normalized;
    if (!config || config.entities.length <= 1) {
      return nothing;
    }

    if (config.navigation.mode === "dropdown") {
      return html`
        <div class="nav">
          <select aria-label="Select entity" .value=${String(this._activeIndex)} @change=${this._handleSelectChange}>
            ${config.entities.map(
              (entity, index) => html`
                <option value=${index} ?selected=${index === this._activeIndex}>
                  ${entity.name}
                </option>
              `,
            )}
          </select>
        </div>
      `;
    }

    if (config.navigation.mode === "arrows") {
      const active = config.entities[this._activeIndex];
      return html`
        <div class="nav arrows">
          <button type="button" @click=${this._previousEntity} aria-label="Previous entity">
            ‹
          </button>
          <span>${active?.name}</span>
          <button type="button" @click=${this._nextEntity} aria-label="Next entity">›</button>
        </div>
      `;
    }

    if (config.navigation.mode === "dots") {
      return html`
        <div class="nav dots">
          ${config.entities.map(
            (entity, index) => html`
              <button
                type="button"
                class=${index === this._activeIndex ? "active" : ""}
                title=${entity.name}
                aria-label=${entity.name}
                aria-pressed=${index === this._activeIndex ? "true" : "false"}
                @click=${() => this._setActiveIndex(index)}
              ></button>
            `,
          )}
        </div>
      `;
    }

    return html`
      <div class="nav tabs">
        ${config.entities.map(
          (entity, index) => html`
            <button
              type="button"
              class=${index === this._activeIndex ? "active" : ""}
              title=${entity.name}
              aria-pressed=${index === this._activeIndex ? "true" : "false"}
              @click=${() => this._setActiveIndex(index)}
            >
              ${entity.name}
            </button>
          `,
        )}
      </div>
    `;
  }

  private _estimatedGridRows(): number {
    const config = this._normalized;
    if (!config) {
      return 6;
    }

    return estimateSectionGridRows(config, this._layoutState(), new Date());
  }

  private _estimatedMasonryRows(): number {
    const config = this._normalized;
    if (!config) {
      return 6;
    }

    return estimateMasonryCardSize(config, this._layoutState(), new Date());
  }

  private _hasEmptyWarning(): boolean {
    return Boolean(this._warning) && this._buckets.length === 0;
  }

  private _layoutState() {
    return {
      loading: this._loading,
      warning: Boolean(this._warning),
      emptyGrid: this._hasEmptyWarning(),
      error: Boolean(this._error),
    };
  }

  private _renderSummary() {
    if (!this._scale || this._buckets.length === 0) {
      return nothing;
    }

    const buckets = this._buckets;
    const scale = this._scale;
    const locale = this.hass?.locale?.language;
    const cached = this._summary;
    if (cached && cached.buckets === buckets && cached.scale === scale && cached.locale === locale) {
      return cached.template;
    }
    let min = Infinity;
    let max = -Infinity;
    let latest: number | null = null;
    for (const { value } of buckets) {
      if (value === null) continue;
      latest = value;
      if (Number.isFinite(value)) {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    const template = min === Infinity ? html`<div class="summary">No bucket data loaded.</div>` : html`
      <div class="summary" aria-live="polite">
        <span>Low ${formatValue(min, scale, locale)}</span>
        <span>High ${formatValue(max, scale, locale)}</span>
        <span>Latest ${formatValue(latest, scale, locale)}</span>
      </div>
    `;
    this._summary = { buckets, scale, locale, template };
    return template;
  }

  private _renderAxisKey() {
    const config = this._normalized;
    if (!config) {
      return nothing;
    }

    return html`
      <div class="axis-key" aria-label="Heatmap encoding">
        <span><b>X</b> ${this._xAxisLabel()}</span>
        <span><b>Y</b> ${this._yAxisLabel()}</span>
        <span><b>Color</b> ${this._colorAxisLabel()}</span>
      </div>
    `;
  }

  private _renderLegend() {
    if (!this._scale) {
      return nothing;
    }

    if (this._legend?.scale !== this._scale) {
      this._legend = { scale: this._scale, gradient: legendGradient(this._scale) };
    }

    const leftLabel = `${this._scale.clippedLow ? "\u2264 " : ""}${formatValue(
      this._scale.min,
      this._scale,
      this.hass?.locale?.language,
    )}`;
    const rightLabel = `${this._scale.clippedHigh ? "\u2265 " : ""}${formatValue(
      this._scale.max,
      this._scale,
      this.hass?.locale?.language,
    )}`;

    return html`
      <div class="legend">
        <span>${leftLabel}</span>
        <div
          class="legend-bar"
          style=${`background: linear-gradient(90deg, ${this._legend.gradient});`}
        ></div>
        <span>${rightLabel}</span>
      </div>
    `;
  }

  private async _loadActiveSeries(): Promise<void> {
    const config = this._normalized;
    const hass = this.hass;
    const activeEntity = config?.entities[this._activeIndex];
    if (!config || !hass || !activeEntity) {
      return;
    }

    const cacheKey = this._seriesCacheKey(config, activeEntity);
    if (this._displayedSeriesKey !== cacheKey) {
      this._clearDisplayedSeries();
    }
    const cached = this._cache.get(cacheKey);
    if (cached && this._isCacheFresh(cached, config.data.refresh_interval)) {
      this._cache.delete(cacheKey);
      this._cache.set(cacheKey, cached);
      // Showing a cached series supersedes any load still in flight for a
      // previous selection. Without this bump that response would pass the
      // sequence check and land its buckets under this entity's title.
      this._loadSeq += 1;
      // The marker belongs to the invalidated generation, not just its key.
      // Reselecting that entity must be able to start a new owned request.
      this._inFlightKey = undefined;
      debugLog(this._debug, "cache hit", () => ({
        entity: activeEntity.entity,
        source: cached.result.source,
        buckets: cached.result.buckets.length,
        ageMs: Date.now() - cached.loadedAt,
      }));
      this._buckets = cached.result.buckets;
      this._scale = cached.scale;
      this._displayedSeriesKey = cacheKey;
      this._warning = cached.result.warning;
      this._error = undefined;
      this._loading = false;
      return;
    }
    const backoff = this._warningBackoff.get(cacheKey);
    if (backoff) {
      if (Date.now() < backoff.retryAfter) {
        this._warningBackoff.delete(cacheKey);
        this._warningBackoff.set(cacheKey, backoff);
        this._loadSeq += 1;
        this._inFlightKey = undefined;
        this._buckets = backoff.result.buckets;
        this._scale = backoff.scale;
        this._displayedSeriesKey = cacheKey;
        this._warning = backoff.result.warning;
        this._error = undefined;
        this._loading = false;
        return;
      }
      this._warningBackoff.delete(cacheKey);
    }
    if (this._inFlightKey === cacheKey) {
      debugLog(this._debug, "load already in flight", () => ({
        entity: activeEntity.entity,
        queue: heatmapRequestQueueState(config.data.max_concurrent_requests),
      }));
      return;
    }
    if (cached) {
      debugLog(this._debug, "cache stale", () => ({
        entity: activeEntity.entity,
        ageMs: Date.now() - cached.loadedAt,
        refreshInterval: config.data.refresh_interval,
      }));
    }

    const seq = ++this._loadSeq;
    this._inFlightKey = cacheKey;
    this._loading = true;
    this._error = undefined;
    this._warning = undefined;
    const loadStart = this._debug ? debugNow() : 0;
    const fetchStart = this._debug ? debugNow() : 0;
    debugLog(this._debug, "load start", () => ({
      entity: activeEntity.entity,
      provider: config.data.provider,
      range: config.range,
      bucket: config.bucket,
    }));

    try {
      const result = await scheduleHeatmapRequest(
        async () => {
          if (seq !== this._loadSeq) {
            throw new StaleHeatmapLoadError();
          }
          return fetchHeatmapBuckets(hass, config, activeEntity);
        },
        {
          maxConcurrent: config.data.max_concurrent_requests,
          isCancelled: () => seq !== this._loadSeq,
          onQueued: !this._debug ? undefined : (state) => debugLog(this._debug, "request queued", () => ({
            entity: activeEntity.entity,
            ...state,
          })),
          onStart: !this._debug ? undefined : (state) => debugLog(this._debug, "request start", () => ({
            entity: activeEntity.entity,
            ...state,
          })),
        },
      );
      if (seq !== this._loadSeq) {
        return;
      }
      const fetchMs = this._debug ? roundMs(debugNow() - fetchStart) : 0;
      const scaleStart = this._debug ? debugNow() : 0;
      const scale = result.buckets.length
        ? buildScale(result.buckets, { ...config.scale, ...activeEntity.scale })
        : undefined;
      const scaleMs = this._debug ? roundMs(debugNow() - scaleStart) : 0;
      const hasData = result.buckets.some((bucket) => bucket.value !== null);
      const isTransientEmptyWarning =
        Boolean(result.warning) && !hasData && !this._isStaticConfigWarning(result);
      if (!isTransientEmptyWarning) {
        this._warningBackoff.delete(cacheKey);
        // Refreshes and cache hits both move the key to the newest end of the map.
        this._cache.delete(cacheKey);
        this._cache.set(cacheKey, { result, scale, loadedAt: Date.now() });
        if (this._cache.size > MAX_CACHE_ENTRIES) {
          this._cache.delete(this._cache.keys().next().value!);
        }
      } else {
        const now = Date.now();
        const refreshMs = config.data.refresh_interval * 1000;
        const backoffMs =
          refreshMs > 0
            ? Math.min(refreshMs, TRANSIENT_WARNING_BACKOFF_MS)
            : TRANSIENT_WARNING_BACKOFF_MS;
        this._warningBackoff.delete(cacheKey);
        this._warningBackoff.set(cacheKey, {
          result,
          scale,
          loadedAt: now,
          retryAfter: now + backoffMs,
        });
        if (this._warningBackoff.size > MAX_CACHE_ENTRIES) {
          this._warningBackoff.delete(this._warningBackoff.keys().next().value!);
        }
      }
      this._buckets = result.buckets;
      this._scale = scale;
      this._displayedSeriesKey = cacheKey;
      this._warning = result.warning;
      debugLog(this._debug, "load complete", () => ({
        entity: activeEntity.entity,
        source: result.source,
        buckets: result.buckets.length,
        fetchMs,
        scaleMs,
        totalMs: roundMs(debugNow() - loadStart),
        scaleMin: scale?.min,
        scaleMax: scale?.max,
        warning: result.warning,
      }));
    } catch (error) {
      if (error instanceof StaleHeatmapLoadError) {
        debugLog(this._debug, "stale queued load skipped", () => ({
          entity: activeEntity.entity,
        }));
        return;
      }
      if (seq !== this._loadSeq) {
        return;
      }
      this._error = error instanceof Error ? error.message : "Could not load heatmap data.";
      // Preserve same-key data only while refreshing. A current failure
      // discards it, including its legend, pixels and hover geometry.
      this._clearDisplayedSeries();
      debugLog(this._debug, "load failed", () => ({
        entity: activeEntity.entity,
        totalMs: roundMs(debugNow() - loadStart),
        error: this._error,
      }));
    } finally {
      // A stale request can have the same key as its successor. Only the
      // current generation may release that successor's in-flight marker.
      if (seq === this._loadSeq) {
        this._inFlightKey = undefined;
        this._loading = false;
      }
    }
  }

  private _clearDisplayedSeries(): void {
    this._buckets = [];
    this._scale = undefined;
    this._summary = undefined;
    this._legend = undefined;
    this._displayedSeriesKey = undefined;
    this._tooltip = undefined;
    this._renderLayout = undefined;
    this._placement = undefined;
    this._placementKey = undefined;
    // render() keeps the canvas mounted during loading and failure. Clear
    // the existing bitmap synchronously, not only the reactive text fields.
    this._drawHeatmap();
  }

  private _requestActiveSeriesLoad(): void {
    if (this._disconnected || !this._normalized || !this.hass) {
      return;
    }

    if (this._shouldDeferLoad()) {
      const config = this._normalized;
      const entity = config.entities[this._activeIndex];
      if (entity) {
        const key = this._seriesCacheKey(this._normalized, entity);
        if (this._inFlightKey && this._inFlightKey !== key) {
          // Deferring the replacement must still revoke the old request's
          // ownership. Keep a same-key request alive when only visibility changes.
          this._loadSeq += 1;
          this._inFlightKey = undefined;
          this._loading = false;
        }
        if (this._displayedSeriesKey !== key) {
          this._clearDisplayedSeries();
          this._error = undefined;
          this._warning = undefined;
        }
      }
      this._deferredLoadPending = true;
      debugLog(this._debug, "load deferred until visible", () => ({
        queue: heatmapRequestQueueState(config.data.max_concurrent_requests),
      }));
      return;
    }

    this._deferredLoadPending = false;
    void this._loadActiveSeries();
  }

  private _shouldDeferLoad(): boolean {
    if (!this._normalized?.data.defer_until_visible) {
      return false;
    }
    if (typeof globalThis.IntersectionObserver === "undefined") {
      return false;
    }
    return !this._visibleForLoad;
  }

  private _setupVisibilityObserver(): void {
    this._visibilityObserver?.disconnect();
    if (typeof globalThis.IntersectionObserver === "undefined") {
      this._visibleForLoad = true;
      return;
    }

    this._visibilityObserver = new IntersectionObserver(
      (entries, observer) => {
        if (observer !== this._visibilityObserver) return;
        const visible = entries.some((entry) => entry.isIntersecting || entry.intersectionRatio > 0);
        if (visible === this._visibleForLoad) {
          return;
        }

        this._visibleForLoad = visible;
        if (visible && this._deferredLoadPending) {
          this._requestActiveSeriesLoad();
        }
      },
      { rootMargin: "320px 0px" },
    );
    this._visibilityObserver.observe(this);
  }

  // The canvas is sized from the wrap's clientWidth at draw time and nothing
  // else redraws it, so a card that gets narrower is squashed by the
  // max-width rule (blurry cells, hover mapped to the wrong bucket) and one
  // that gets wider leaves a gap. Redraw whenever the measured width moves
  // away from the width of the last draw.
  private _setupResizeObserver(): void {
    this._resizeObserver?.disconnect();
    if (typeof globalThis.ResizeObserver === "undefined") {
      return;
    }

    this._resizeObserver = new ResizeObserver(() => {
      const wrap = this.renderRoot?.querySelector(".canvas-wrap");
      if (!wrap || wrap.clientWidth <= 0) return;
      const width = canvasWidthForContainer(wrap.clientWidth);
      if (this._drawPendingForWidth || (this._renderLayout && width !== this._renderLayout.width)) {
        this._drawHeatmap();
      }
    });
    this._resizeObserver.observe(this);
  }

  private _seriesCacheKey(
    config: NormalizedConfig,
    activeEntity: NormalizedConfig["entities"][number],
  ): string {
    return JSON.stringify({
      entity: activeEntity.entity,
      range: config.range,
      bucket: config.bucket,
      data: {
        provider: config.data.provider,
        max_cells: config.data.max_cells,
        raw_history_hours: config.data.raw_history_hours,
      },
      missing: config.missing.mode,
      scale: { ...config.scale, ...activeEntity.scale },
    });
  }

  private _isCacheFresh(cached: CachedSeries, refreshInterval: number): boolean {
    if (refreshInterval <= 0) {
      return true;
    }
    return Date.now() - cached.loadedAt < refreshInterval * 1000;
  }

  private _isStaticConfigWarning(result: ProviderResult): boolean {
    if (!result.warning) {
      return false;
    }
    return (
      result.source === "current" ||
      result.warning.includes("data.raw_history_hours") ||
      result.warning.includes("does not expose callApi")
    );
  }

  private _drawHeatmap(): void {
    const canvas = this.renderRoot?.querySelector("canvas");
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    if (!this._scale) {
      this._drawPendingForWidth = false;
      this._renderLayout = undefined;
      this._placement = undefined;
      this._placementKey = undefined;
      this._tooltip = undefined;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const drawStart = this._debug ? debugNow() : 0;

    const containerWidth = canvas.parentElement?.clientWidth ?? 320;
    if (containerWidth <= 0) {
      this._drawPendingForWidth = true;
      return;
    }
    this._drawPendingForWidth = false;
    // Read computed theme tokens before mutating canvas dimensions/styles.
    const axisColors = this._normalized?.axes.show ? this._readAxisColors() : undefined;
    const width = canvasWidthForContainer(containerWidth);
    const maxCanvasHeight = this._boundedCanvasHeight();
    const layout = this._calculateLayout(width, maxCanvasHeight);
    const { canvasWidth, height } = layout;
    const dpr = window.devicePixelRatio;
    const ratio = Math.min(
      Number.isFinite(dpr) && dpr > 0 ? dpr : 1,
      MAX_CANVAS_DIMENSION / Math.max(canvasWidth, height),
      Math.sqrt(MAX_CANVAS_PIXELS / (canvasWidth * height)),
    );
    const bitmapWidth = Math.max(1, Math.floor(canvasWidth * ratio));
    const bitmapHeight = Math.max(1, Math.floor(height * ratio));
    // Shrink before growing the other dimension on a redraw.
    if (canvas.height > bitmapHeight) canvas.height = bitmapHeight;
    if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
    if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;
    canvas.style.height = `${height}px`;
    canvas.style.width = `${canvasWidth}px`;
    ctx.setTransform(bitmapWidth / canvasWidth, 0, 0, bitmapHeight / height, 0, 0);
    ctx.clearRect(0, 0, canvasWidth, height);
    this._drawAxes(ctx, layout, axisColors);

    const fontSize = this._showTileValues() ? cellValueFontSize(layout.cell) : 0;
    let defaultFixedFormat: Intl.NumberFormat | undefined;
    let defaultCompactFormat: Intl.NumberFormat | undefined;
    if (fontSize > 0) {
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(1.5, fontSize / 4);
      const span = Math.abs(this._scale.max - this._scale.min);
      const fractionDigits = cellValueFractionDigits(span, layout.cell);
      defaultFixedFormat = this._cellNumberFormat(`fixed:${fractionDigits}`, {
        maximumFractionDigits: fractionDigits,
        minimumFractionDigits: fractionDigits,
      });
      if (layout.cell < 24) {
        defaultCompactFormat = this._cellNumberFormat("compact:1", {
          compactDisplay: "short",
          maximumFractionDigits: 1,
          notation: "compact",
        });
      }
    }

    const cellColor = { fill: "", darkText: false };
    let lastFillStyle = "";
    for (const cell of this._placement?.cells ?? []) {
      const bucket = this._buckets[cell.index];
      if (!bucket) {
        continue;
      }
      // Repeated wall-clock hours (the fall-back 01:00 pair) split their column
      // instead of overwriting each other, so both logical cells stay visible.
      const cellWidth = layout.cell / cell.slots;
      const x = layout.gridX + cell.col * (layout.cell + layout.gap) + cell.slot * cellWidth;
      const y = layout.gridY + cell.row * (layout.cell + layout.gap);
      resolveCellColor(bucket.value, this._scale, cellColor);
      const fill = cellColor.fill;
      const missing = !Number.isFinite(bucket.value);
      if (missing) ctx.globalAlpha = 0.22;
      if (lastFillStyle !== fill) {
        ctx.fillStyle = fill;
        lastFillStyle = fill;
      }
      ctx.fillRect(x, y, cellWidth, layout.cell);
      if (missing) ctx.globalAlpha = 1;

      if (bucket.quality === "carried") {
        const markerColor = "rgba(255, 255, 255, 0.34)";
        if (lastFillStyle !== markerColor) {
          ctx.fillStyle = markerColor;
          lastFillStyle = markerColor;
        }
        const markerHeight = Math.min(3, layout.cell);
        ctx.fillRect(x, y + layout.cell - markerHeight, cellWidth, markerHeight);
      }

      if (fontSize > 0 && bucket.value !== null) {
        lastFillStyle = this._drawCellValue(
          ctx,
          bucket.value,
          layout,
          x,
          y,
          cellColor.darkText,
          cellWidth,
          cell.slots === 1 ? defaultFixedFormat : undefined,
          cell.slots === 1 ? defaultCompactFormat : undefined,
          lastFillStyle,
        );
      }
    }

    this._renderLayout = layout;
    this._lastDrawnLocale = this.hass?.locale?.language ?? "";
    debugLog(this._debug, "draw complete", () => ({
      buckets: this._buckets.length,
      cols: layout.cols,
      rows: layout.rows,
      cell: layout.cell,
      width: layout.width,
      height: layout.height,
      maxCanvasHeight,
      ms: roundMs(debugNow() - drawStart),
    }));
  }

  private _calculateLayout(width: number, maxHeight?: number): HeatmapRenderLayout {
    const interval = this._normalized?.bucket.interval ?? "day";
    const buckets = this._buckets;
    const count = Math.max(1, buckets.length);
    const cols = columnsForInterval(interval, count);
    const firstStart = buckets[0]?.start;
    const lastStart = buckets[buckets.length - 1]?.start;
    const cached = this._placementKey;
    let placement = this._placement;
    if (
      !placement || !cached ||
      cached.buckets !== buckets || cached.length !== buckets.length ||
      cached.firstStart !== firstStart || cached.lastStart !== lastStart ||
      cached.interval !== interval || cached.cols !== cols
    ) {
      placement = placeBucketsOnGrid(buckets, interval, cols);
      this._placement = placement;
      this._placementKey = { buckets, length: buckets.length, firstStart, lastStart, interval, cols };
    }
    const fit = fitCanvasColumns({
      width, cols, interval,
      labelWidth: this._shouldShowRowLabels() ? rowLabelWidthForInterval(interval) : 0,
      reserveValues: this._shouldReserveForTileValues(),
    });
    const { labelWidth } = fit;
    let gap = fit.gap;
    const labelHeight = this._shouldShowXAxisLabels() ? 18 : 0;
    const rows = placement.rows;
    let cell = fit.cell;
    if (maxHeight !== undefined && Number.isFinite(maxHeight)) {
      const available = Math.max(0, maxHeight - labelHeight);
      // Preserve three colored pixels per pixel of spacing, as in the width
      // fit. A gap of g needs 3g pixels in each row and g between rows.
      gap = Math.min(gap, Math.floor(available / (4 * rows - 1)));
      cell = Math.max(1, Math.min(cell, Math.floor((available - (rows - 1) * gap) / rows)));
    }
    const actualGridWidth = cols * cell + Math.max(0, cols - 1) * gap;
    const gridHeight = rows * cell + Math.max(0, rows - 1) * gap;
    const height = labelHeight + gridHeight;

    // Keep the fractional-column remainder on width-fitted grids and leave
    // room for the last axis label on a grid narrower than its container.
    const rightMargin = Math.max(8, cols - 1);
    return {
      canvasWidth: Math.min(fit.width, labelWidth + actualGridWidth + rightMargin),
      cols,
      rows,
      cell,
      gap,
      width: fit.width,
      height,
      gridX: labelWidth,
      gridY: labelHeight,
      gridWidth: actualGridWidth,
      gridHeight,
    };
  }

  private _drawCellValue(
    ctx: CanvasRenderingContext2D,
    value: number,
    layout: HeatmapRenderLayout,
    x: number,
    y: number,
    darkText: boolean,
    cellWidth: number,
    fixedFormat: Intl.NumberFormat | undefined,
    compactFormat: Intl.NumberFormat | undefined,
    lastFillStyle: string,
  ): string {
    if (!Number.isFinite(value) || !this._scale) {
      return lastFillStyle;
    }
    const label = fixedFormat
      ? (Math.abs(value) >= 1000 && compactFormat ? compactFormat : fixedFormat).format(value)
      : this._formatCellValue(value, cellWidth);
    if (!label) {
      return lastFillStyle;
    }

    const textColor = darkText ? "#111827" : "#ffffff";
    const outlineColor = darkText ? "rgba(255, 255, 255, 0.26)" : "rgba(0, 0, 0, 0.32)";
    const centerX = x + cellWidth / 2;
    const centerY = y + layout.cell / 2 + 0.5;
    const maxWidth = Math.max(4, cellWidth - 2);

    // The contrasting outline depends on the fill; adjacent cells often share it.
    if (ctx.strokeStyle !== outlineColor) ctx.strokeStyle = outlineColor;
    if (lastFillStyle !== textColor) ctx.fillStyle = textColor;
    ctx.strokeText(label, centerX, centerY, maxWidth);
    ctx.fillText(label, centerX, centerY, maxWidth);
    return textColor;
  }

  private _formatCellValue(value: number, cell: number): string {
    if (!Number.isFinite(value) || !this._scale) {
      return "";
    }

    const abs = Math.abs(value);
    if (abs >= 1000 && cell < 24) {
      return this._cellNumberFormat("compact:1", {
        compactDisplay: "short",
        maximumFractionDigits: 1,
        notation: "compact",
      }).format(value);
    }

    const span = Math.abs(this._scale.max - this._scale.min);
    const fractionDigits = cellValueFractionDigits(span, cell);

    return this._cellNumberFormat(`fixed:${fractionDigits}`, {
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    }).format(value);
  }

  private _cellNumberFormat(variant: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
    // Intl.NumberFormat construction is expensive and _formatCellValue runs
    // once per visible cell per draw, so memoize the handful of distinct
    // locale/option combinations instead of allocating per cell.
    const key = `${this.hass?.locale?.language ?? ""}|${variant}`;
    let format = this._cellFormatCache.get(key);
    if (!format) {
      if (this._cellFormatCache.size >= 8) {
        this._cellFormatCache.clear();
      }
      format = numberFormat(this.hass?.locale?.language, options);
      this._cellFormatCache.set(key, format);
    }
    return format;
  }

  private _boundedCanvasHeight(): number | undefined {
    if (!this._shouldBoundToGrid()) {
      return undefined;
    }
    const rows = this._config?.grid_options?.rows;
    if (typeof rows !== "number" || !Number.isFinite(rows) || rows <= 0) {
      return undefined;
    }

    const config = this._normalized;
    if (!config) {
      return undefined;
    }

    return Math.max(0, sectionSpanHeight(rows) - estimateCardChromeHeight(config, this._layoutState()));
  }

  private _shouldBoundToGrid(): boolean {
    const mode = this._normalized?.layout.bound_to_grid ?? "auto";
    if (mode === true) {
      return true;
    }
    if (mode === false) {
      return false;
    }

    const rows = this._config?.grid_options?.rows;
    return typeof rows === "number" && Number.isFinite(rows) && rows > 0;
  }

  private _readAxisColors(): { textColor: string; gridLine: string } {
    const style = getComputedStyle(this);
    return {
      textColor: style.getPropertyValue("--secondary-text-color").trim() || "#64748b",
      gridLine: style.getPropertyValue("--divider-color").trim() || "#d8dee8",
    };
  }

  private _drawAxes(
    ctx: CanvasRenderingContext2D,
    layout: HeatmapRenderLayout,
    colors?: { textColor: string; gridLine: string },
  ): void {
    if (!this._normalized?.axes.show) {
      return;
    }

    const { textColor, gridLine } = colors ?? this._readAxisColors();

    ctx.save();
    ctx.font = "11px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillStyle = textColor;
    ctx.strokeStyle = gridLine;
    ctx.lineWidth = 1;

    if (this._normalized.axes.x_labels) {
      for (const tick of this._xAxisTicks(layout)) {
        // Anchor the label to the part of its column the alignment implies:
        // a centred label sits over the column centre, a right-aligned one
        // ends at the column's right edge. Using the left edge for all three
        // drew centred labels half a cell to the left of the column they name.
        const left = layout.gridX + tick.col * (layout.cell + layout.gap);
        const x =
          tick.align === "center"
            ? left + layout.cell / 2
            : tick.align === "right"
              ? left + layout.cell
              : left;
        ctx.textAlign = tick.align;
        ctx.textBaseline = "top";
        ctx.fillText(tick.label, x, 0);
      }
    }

    if (this._shouldShowRowLabels() && layout.gridX >= 12) {
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let row = 0; row < layout.rows; row += 1) {
        const bucket = this._firstBucketInRow(row);
        if (!bucket) {
          continue;
        }
        const y = layout.gridY + row * (layout.cell + layout.gap) + layout.cell / 2;
        ctx.fillText(
          this._rowLabel(bucket.start),
          layout.gridX - 8,
          y,
          Math.max(1, layout.gridX - 12),
        );
      }

      ctx.beginPath();
      ctx.moveTo(layout.gridX - 3.5, layout.gridY);
      ctx.lineTo(layout.gridX - 3.5, layout.gridY + layout.gridHeight);
      ctx.stroke();
    }

    ctx.restore();
  }

  private _handleCanvasMove(event: MouseEvent): void {
    if (!this._renderLayout || !this._scale || !this._normalized?.tooltip.show) {
      return;
    }
    const canvas = event.currentTarget as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      this._tooltip = undefined;
      return;
    }
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;
    // CSS may scale the canvas before a resize redraw, or below the minimum
    // layout width. Hit-test in layout pixels, but place the tooltip in CSS pixels.
    const x = pointerX * this._renderLayout.canvasWidth / rect.width;
    const y = pointerY * this._renderLayout.height / rect.height;
    const stride = this._renderLayout.cell + this._renderLayout.gap;
    if (
      x < this._renderLayout.gridX ||
      x > this._renderLayout.gridX + this._renderLayout.gridWidth ||
      y < this._renderLayout.gridY ||
      y > this._renderLayout.gridY + this._renderLayout.gridHeight
    ) {
      this._tooltip = undefined;
      return;
    }
    const col = Math.floor((x - this._renderLayout.gridX) / stride);
    const row = Math.floor((y - this._renderLayout.gridY) / stride);
    const withinColumn = x - this._renderLayout.gridX - col * stride;
    const withinRow = y - this._renderLayout.gridY - row * stride;
    if (withinColumn >= this._renderLayout.cell || withinRow >= this._renderLayout.cell) {
      this._tooltip = undefined;
      return;
    }
    const hit = col < this._renderLayout.cols && this._placement
      ? gridCellsAt(this._placement, row, col)
      : undefined;
    let cell: GridCell | undefined;
    if (Array.isArray(hit)) {
      const slots = hit[0]?.slots ?? 1;
      const slot = Math.min(
        slots - 1,
        Math.max(0, Math.floor((withinColumn / this._renderLayout.cell) * slots)),
      );
      cell = hit[slot];
    } else {
      cell = hit;
    }
    const bucket = cell ? this._buckets[cell.index] : undefined;

    if (!cell || !bucket) {
      this._tooltip = undefined;
      return;
    }

    const containerWidth = canvas.parentElement?.clientWidth || rect.width;
    const tooltipX = Math.max(0, Math.min(pointerX + 12, Math.max(0, containerWidth - TOOLTIP_WIDTH)));
    const tooltipY = Math.max(4, pointerY - 28);
    const locale = this.hass?.locale?.language;
    if (
      this._tooltip?.bucket === bucket &&
      this._tooltipLocale === locale &&
      Math.round(this._tooltip.x) === Math.round(tooltipX) &&
      Math.round(this._tooltip.y) === Math.round(tooltipY)
    ) {
      return;
    }
    this._tooltipLocale = locale;

    const offset = cell.slots > 1 || cell.repeatedLocalStart ? ` (${utcOffsetLabel(bucket.start)})` : "";
    const label = `${this._formatDate(bucket.start)}${offset} - ${this._formatDate(bucket.end)}: ${formatValue(
      bucket.value,
      this._scale,
      locale,
    )}`;
    this._tooltip = {
      x: tooltipX,
      y: tooltipY,
      bucket,
      label,
    };
  }

  private _handleCanvasClick(): void {
    this._openActiveEntityDetails();
  }

  private _handleCanvasKeyDown(event: KeyboardEvent): void {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    this._openActiveEntityDetails();
  }

  private _openActiveEntityDetails(): void {
    const config = this._normalized;
    const activeEntity = config?.entities[this._activeIndex];
    if (!activeEntity) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        bubbles: true,
        composed: true,
        detail: { entityId: activeEntity.entity },
      }),
    );
  }

  private _showTileValues(): boolean {
    return this._tileValuesOverride ?? this._normalized?.tiles.show_values ?? false;
  }

  private _shouldReserveForTileValues(): boolean {
    return Boolean(
      this._normalized?.tiles.show_values ||
      this._normalized?.tiles.show_value_toggle,
    );
  }

  private _toggleTileValues(event: Event): void {
    event.stopPropagation();
    this._tileValuesOverride = !this._showTileValues();
  }

  private _heatmapDescription(title: string): string {
    return `${title} heatmap. X axis ${this._xAxisLabel()}, Y axis ${this._yAxisLabel()}, color ${this._colorAxisLabel()}. Press Enter to open entity details.`;
  }

  private _clearTooltip(): void {
    this._tooltip = undefined;
  }

  private _setActiveIndex(index: number): void {
    if (!this._normalized || index < 0 || index >= this._normalized.entities.length) {
      return;
    }
    this._activeIndex = index;
  }

  private _resolveActiveIndex(config: NormalizedConfig, previousEntity: string | undefined): number {
    if (previousEntity) {
      return Math.max(0, config.entities.findIndex((entity) => entity.entity === previousEntity));
    }
    return Math.min(this._activeIndex, config.entities.length - 1);
  }

  private _previousEntity(): void {
    if (!this._normalized) {
      return;
    }
    const count = this._normalized.entities.length;
    this._activeIndex = (this._activeIndex + count - 1) % count;
  }

  private _nextEntity(): void {
    if (!this._normalized) {
      return;
    }
    this._activeIndex = (this._activeIndex + 1) % this._normalized.entities.length;
  }

  private _handleSelectChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this._setActiveIndex(Number(select.value));
  }

  private _formatEntityState(stateObj: HassEntity): string {
    if (this.hass?.formatEntityState) {
      return this.hass.formatEntityState(stateObj);
    }
    const unit = stateObj.attributes.unit_of_measurement
      ? ` ${String(stateObj.attributes.unit_of_measurement)}`
      : "";
    return `${stateObj.state}${unit}`;
  }

  private _formatDate(date: Date): string {
    const interval = this._normalized?.bucket.interval ?? "day";
    return formatBucketDate(date, interval, this.hass?.locale?.language);
  }

  private _xAxisLabel(): string {
    return axisLabelsForInterval(this._normalized?.bucket.interval).x;
  }

  private _yAxisLabel(): string {
    return axisLabelsForInterval(this._normalized?.bucket.interval).y;
  }

  private _colorAxisLabel(): string {
    const value = this._bucketValueLabel(this._normalized?.bucket.value);
    const unit = this._scale?.unit ? ` (${this._scale.unit})` : "";
    return `${value}${unit}`;
  }

  private _bucketValueLabel(value?: string): string {
    switch (value) {
      case "mean":
        return "average value";
      case "max":
        return "peak value";
      case "min":
        return "low value";
      case "last":
      case "state":
        return "last value";
      case "sum":
        return "total";
      case "delta":
      case "change":
        return "change";
      case "count":
        return "sample count";
      case "percent_on":
        return "percent on";
      case "duration_on":
        return "time on";
      default:
        return "bucket value";
    }
  }

  private _shouldShowRowLabels(): boolean {
    return Boolean(
      this._normalized?.axes.show && this._normalized.axes.y_labels && this._buckets.length > 0,
    );
  }

  private _shouldShowXAxisLabels(): boolean {
    return Boolean(
      this._normalized?.axes.show && this._normalized.axes.x_labels && this._buckets.length > 0,
    );
  }

  private _xAxisTicks(layout: HeatmapRenderLayout): Array<{
    col: number;
    label: string;
    align: CanvasTextAlign;
  }> {
    const interval = this._normalized?.bucket.interval;
    if (interval === "hour") {
      return this._timeTicks([0, 6, 12, 18, 23]);
    }
    if (interval === "5minute") {
      return fiveMinuteElapsedTicks();
    }
    if (interval === "day") {
      return weekdayTickLabels(this.hass?.locale?.language);
    }
    if (interval === "month") {
      return monthTickLabels(this.hass?.locale?.language);
    }

    const last = Math.max(0, layout.cols - 1);
    return [
      { col: 0, label: "Start", align: "left" },
      { col: last, label: "End", align: "right" },
    ];
  }

  private _timeTicks(cols: number[]): Array<{
    col: number;
    label: string;
    align: CanvasTextAlign;
  }> {
    return cols.map((col, index) => {
      const bucket = this._firstBucketInColumn(col);
      return {
        col,
        label: bucket ? this._formatHour(bucket.start) : String(col),
        align:
          index === 0
            ? ("left" as const)
            : index === cols.length - 1
              ? ("right" as const)
              : ("center" as const),
      };
    });
  }

  private _firstBucketInRow(row: number): BucketValue | undefined {
    const cell = this._placement?.firstInRow[row];
    return cell ? this._buckets[cell.index] : undefined;
  }

  private _firstBucketInColumn(col: number): BucketValue | undefined {
    const cell = this._placement?.firstInColumn[col];
    return cell ? this._buckets[cell.index] : undefined;
  }

  private _formatHour(date: Date): string {
    return formatHourTick(date, this.hass?.locale?.language);
  }

  private _rowLabel(date: Date): string {
    const interval = this._normalized?.bucket.interval ?? "day";
    return formatRowStart(date, interval, this.hass?.locale?.language);
  }

  static override styles = css`
    :host {
      box-sizing: border-box;
      display: block;
    }

    ha-card {
      box-sizing: border-box;
      overflow: hidden;
      width: 100%;
    }

    ha-card.grid-bound {
      max-width: 100%;
    }

    .header {
      align-items: flex-start;
      display: flex;
      gap: 12px;
      justify-content: space-between;
      padding: 16px 16px 8px;
    }

    .title {
      color: var(--primary-text-color);
      font-size: 18px;
      font-weight: 600;
      line-height: 1.25;
    }

    .subtitle {
      color: var(--secondary-text-color);
      font-size: 12px;
      line-height: 1.4;
      margin-top: 2px;
    }

    .state-chip {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      color: var(--primary-text-color);
      font-size: 12px;
      line-height: 1;
      padding: 7px 10px;
      white-space: nowrap;
    }

    .header-actions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
      gap: 6px;
    }

    .tile-value-toggle {
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      min-height: 28px;
      padding: 0 8px;
      white-space: nowrap;
    }

    .nav {
      align-items: center;
      display: flex;
      gap: 8px;
      padding: 0 16px 10px;
    }

    .tabs {
      flex-wrap: wrap;
    }

    button,
    select {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      color: var(--primary-text-color);
      font: inherit;
      min-height: 32px;
    }

    button {
      cursor: pointer;
      padding: 0 10px;
    }

    button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color);
    }

    .arrows {
      justify-content: space-between;
    }

    .arrows span {
      color: var(--primary-text-color);
      font-weight: 600;
    }

    .dots button {
      border-radius: 50%;
      height: 12px;
      min-height: 12px;
      padding: 0;
      width: 12px;
    }

    .body {
      padding: 0 16px 16px;
    }

    .grid-bound .body {
      overflow: hidden;
    }

    .canvas-wrap {
      min-height: 88px;
      position: relative;
    }

    .grid-bound .canvas-wrap {
      min-height: 0;
      overflow: visible;
    }

    .grid-bound .canvas-clip {
      overflow: hidden;
    }

    .axis-key {
      align-items: center;
      color: var(--secondary-text-color);
      display: flex;
      flex-wrap: wrap;
      font-size: 12px;
      gap: 8px 14px;
      margin: 0 0 8px;
    }

    .axis-key b {
      color: var(--primary-text-color);
      font-weight: 700;
      margin-right: 3px;
    }

    canvas {
      display: block;
      max-width: 100%;
    }

    .status {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--secondary-text-color);
      font-size: 11px;
      line-height: 1.25;
      margin-bottom: 8px;
      max-width: 100%;
      overflow: hidden;
      padding: 6px 8px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .status.warning {
      border-color: var(--warning-color, #f2c14e);
      color: var(--primary-text-color);
    }

    .status.warning[data-empty-grid] {
      white-space: normal;
    }

    .status.error {
      border-color: var(--error-color, #db4437);
      color: var(--error-color, #db4437);
    }

    .summary {
      color: var(--secondary-text-color);
      display: flex;
      flex-wrap: wrap;
      font-size: 12px;
      gap: 10px;
      justify-content: space-between;
      margin-top: 10px;
    }

    .legend {
      align-items: center;
      color: var(--secondary-text-color);
      display: grid;
      font-size: 12px;
      gap: 8px;
      grid-template-columns: auto 1fr auto;
      margin-top: 12px;
    }

    .legend-bar {
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      height: 9px;
    }

    .tooltip {
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 8px rgba(0, 0, 0, 0.22));
      color: var(--primary-text-color);
      font-size: 12px;
      box-sizing: border-box;
      max-width: min(100%, ${TOOLTIP_WIDTH}px);
      overflow-wrap: anywhere;
      padding: 6px 8px;
      pointer-events: none;
      position: absolute;
      z-index: 1;
    }

    .empty {
      color: var(--secondary-text-color);
      padding: 16px;
    }
  `;
}

class UniversalHeatmapCardEditor extends LitElement {
  static override properties = {
    hass: { attribute: false },
    _config: { state: true, hasChanged: () => true },
  };

  hass?: HomeAssistant;
  private _config?: HeatmapCardConfig;
  private readonly _form = buildEditorFormConfig();

  setConfig(config: HeatmapCardConfig): void {
    this._config = config;
  }

  protected override render() {
    if (!this._config) {
      return nothing;
    }

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${editorFormData(this._config)}
        .schema=${this._form.schema}
        .computeLabel=${this._form.computeLabel}
        .computeHelper=${this._form.computeHelper}
        @value-changed=${this._handleValueChanged}
      ></ha-form>
      ${this._renderEntityNameEditor()}
    `;
  }

  private _handleValueChanged(event: CustomEvent<{ value?: Record<string, unknown> }>): void {
    if (this._config && event.detail.value) {
      this._applyConfig(mergeEditorForm(this._config, event.detail.value, this._form));
    }
  }

  private _renderEntityNameEditor() {
    if (!this._config) {
      return nothing;
    }

    const entries = editorEntityEntries(this._config);
    if (entries.length === 0) {
      return nothing;
    }

    return html`
      <section class="editor-section" aria-label="Entity labels">
        <div class="editor-title">Entity labels</div>
        <div class="editor-helper">
          Optional tab/card labels. Leave blank to use Home Assistant's entity name.
        </div>
        ${entries.map((entry, index) => {
          const entity = typeof entry === "string" ? entry : entry.entity;
          const alias = typeof entry === "string" ? "" : entry.name ?? "";
          return html`
            <label class="alias-row">
              <span class="alias-copy">
                <span class="alias-entity">${entity}</span>
                <span class="alias-default">${this._defaultEntityName(entity)}</span>
              </span>
              <input
                .value=${alias}
                placeholder="Use Home Assistant name"
                @input=${(event: Event) => this._handleEntityNameInput(index, event)}
              />
            </label>
          `;
        })}
      </section>
    `;
  }

  private _handleEntityNameInput(index: number, event: Event): void {
    if (!this._config) {
      return;
    }

    const input = event.target as HTMLInputElement;
    this._applyConfig(updateEditorEntityName(this._config, index, input.value));
  }

  private _defaultEntityName(entityId: string): string {
    const stateObj = getEntityState(this.hass, entityId);
    if (stateObj && this.hass?.formatEntityName) {
      return this.hass.formatEntityName(stateObj);
    }
    if (stateObj?.attributes.friendly_name) {
      return String(stateObj.attributes.friendly_name);
    }
    return entityId;
  }

  private _applyConfig(nextConfig: HeatmapCardConfig): void {
    delete nextConfig.entity;
    this._config = nextConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        bubbles: true,
        composed: true,
        detail: { config: nextConfig },
      }),
    );
  }

  static override styles = css`
    .editor-section {
      border-top: 1px solid var(--divider-color);
      margin-top: 16px;
      padding-top: 16px;
    }

    .editor-title {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 4px;
    }

    .editor-helper {
      color: var(--secondary-text-color);
      font-size: 12px;
      line-height: 1.4;
      margin-bottom: 12px;
    }

    .alias-row {
      align-items: center;
      display: grid;
      gap: 10px;
      grid-template-columns: minmax(0, 1fr) minmax(140px, 220px);
      margin: 0 0 10px;
    }

    .alias-copy {
      min-width: 0;
    }

    .alias-entity,
    .alias-default {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .alias-entity {
      color: var(--primary-text-color);
      font-size: 13px;
    }

    .alias-default {
      color: var(--secondary-text-color);
      font-size: 12px;
      margin-top: 2px;
    }

    input {
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      font: inherit;
      min-height: 40px;
      padding: 8px 10px;
      width: 100%;
    }

    input::placeholder {
      color: var(--secondary-text-color);
    }

    input:focus {
      border-color: var(--primary-color);
      outline: none;
    }

    @media (max-width: 640px) {
      .alias-row {
        grid-template-columns: 1fr;
      }
    }
  `;
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, UniversalHeatmapCard);
}

if (!customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, UniversalHeatmapCardEditor);
}

declare global {
  interface Window {
    customCards?: Array<Record<string, unknown>>;
  }
}

if (typeof window !== "undefined") {
  const cards = window.customCards ??= [];
  if (!cards.some((entry) => entry?.type === CARD_TAG)) {
    cards.push({
      type: CARD_TAG,
      name: CARD_NAME,
      preview: true,
      description: "Canvas heatmaps for Home Assistant recorder statistics and short history ranges.",
      documentationURL: "https://github.com/gcs8/universal-heatmap-card",
    });
  }
}

console.info(
  `%c${CARD_NAME}%c ${CARD_VERSION}`,
  "color: #3a6ea5; font-weight: 700;",
  "color: inherit;",
);
