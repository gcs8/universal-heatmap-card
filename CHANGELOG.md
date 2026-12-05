# Changelog

## 0.1.6

- Validated `scale.stops` color tokens, finite `scale.min`/`scale.max` bounds, `domain.object_id` entity IDs, own-property state/statistics lookups, and malformed statistics/history response shapes. (PR #93)
- Validated YAML card sections, option enums, positive numeric limits, and YAML timestamps while enforcing `data.max_cells` before allocating windows and keeping provider failure warnings generic. (#76, #77, PR #96)
- Kept local fixture credential files ignored by Git and outside the Vite dev server, bound dev/preview servers to `127.0.0.1`, and omitted the Home Assistant URL from exported fixture metadata. (PR #91)
- Reconciled visual-editor `auto` preset selection with entity inference, handled Kelvin and Unicode temperature metadata (excluding color-temperature sensors), and aligned the fixture exporter with runtime preset inference. (#78, #81, PR #94)
- Requested recorder statistics from the aligned first bucket boundary, handled midnight and sub-hour daylight-saving transitions (including `America/Havana`, `Africa/Casablanca`, and `Australia/Lord_Howe`), and kept monthly labels Gregorian. (#82, PR #95)
- Preserved request queue capacity across cancellations and callback failures, rejected non-finite recorder/history values, carried cumulative `delta`/`change` across buckets, and kept unimplemented binary metrics out of numeric editor options. (#85, PR #98)
- Hardened card lifecycle state cleanup on disconnect and invalid config, added bounded LRU caching with transient warning backoff, added invalid-locale fallbacks, and avoided call-stack limits on large history buckets. (#84, PR #99)
- Fitted bounded grids continuously down to 1 px per row, bounded canvas backing-store dimensions and pixel area, kept tooltips unclipped on short bounded cards and relative to wrapper width, fixed gap hover hit-testing, and fixed `scale.invert` stop mirroring and `-0` formatting. (#86, PR #104)
- Switched visual editing to the registered custom editor element to preserve YAML-only fields and blank titles, filtered dynamic runtime presets to supported bucket values, fixed multi-entity demo fallback, and hardened fixture sync argument/WebSocket handling. (#87, PR #102)
- Eliminated idle `hass` render churn for unrelated entity updates and optimized formatting, scale building, color parsing, hover lookups, and history bucketing hot paths. (#88, PR #103)
- Minified the production HACS bundle with Terser (`dist/universal-heatmap-card.js` reduced to 85.46 kB / 27.07 kB gzip), published a static README preview SVG, and aligned Node engine metadata. (#90, PR #101)
- Hardened CI workflow permissions, action SHA pins, and resource guards; eliminated duplicate PR runs; added multi-timezone test coverage and rendered accessibility checks; isolated app TypeScript config; and wired the performance harness to `src/`. (#79, #80, #83, #89, PRs #92, #97, #100)
- Updated dev toolchain dependencies to Vite 8.4.0, Vitest 4.1.12, Terser 5.51.4, and `@types/node` 22.20.7 with zero `npm audit --omit optional` vulnerabilities. (PRs #91, #101, #105, #106)

## 0.1.5

- Kept every hourly and 5-minute column inside narrow canvases, with shared width-fit rules for rendering and height estimates. (#66)
- Reduced narrow-grid gaps so colored cells remain visible instead of spending most of the width on spacing. (#71)
- Cleared the previous entity's cells, legend, summary and hover targets while a different uncached entity loads or fails. Same-series refreshes keep their own data while pending. (#68)
- Left not-yet-started missing buckets empty under zero/carry-forward modes and used one captured fetch time across statistics/history fallback. (#67)
- Documented and regression-tested raw-history limits in elapsed hours, including 23/25-hour local days, without changing the configured cap. (#69)
- Reported the actual elapsed window and configured raw-history cap in rejection warnings, without describing custom caps as defaults. (#72)
- Inferred battery presets from units and explicit device class instead of name alone, preserving other explicit metric classes. (#54, PR #60)
- Aligned Gregorian weekday/month labels and grid placement after preset inference. (#49, PR #62)
- Read recorder `change` for `bucket.value: sum` so statistics show per-bucket totals rather than cumulative meter totals. Raw-history sums remain sums of samples and are documented separately. (#52)
- Documented the existing `scale.ignore_zero: auto` rule and zero-color clamping without changing scale behavior. (#56)
- Kept cached selections and reselected requests tied to their current load generation so stale responses cannot replace another entity's heatmap or clear its request marker. (#53)
- Redraw the canvas when its width changes and map hover coordinates through CSS scaling. (#51)
- Anchored x-axis labels to the correct column edge or center. (#55)
- Selected Celsius comfort stops from each temperature entity's metadata while preserving Fahrenheit defaults and explicit scale overrides. (#50)
- Updated Vite, TypeScript, Node types and the pinned setup-node action. Updated Vitest for TypeScript 7 compatibility and refreshed source-map-js to clear dependency advisories.

## 0.1.4

- Fixed raw-history requests so `provider: history` and automatic history fallback send filters in the GET query string instead of a rejected request body. (#16, PR #21)
- Validated zero-length, reversed, and unparseable ranges during config normalization so Home Assistant can render its normal configuration error. (#18, PR #22)
- Reused number formatters and resolved cell fill colors during drawing to reduce redraw work when tile values are visible. (#20, PR #23)
- Preserved negative values when zero is ignored, including signed series that also contain zero. (#24, PR #30)
- Kept day-aligned `range.hours` windows anchored to local midnight across daylight-saving transitions. (#25, PR #31)
- Preserved every elapsed hourly bucket across daylight-saving transitions, kept each local day on its own row, and distinguished both repeated fallback hours. (#15, PR #32)
- Inferred presets from the active entity and resolved per-entity presets without leaking card-level units, bounds, or stops. (#17, #27, PR #34)
- Kept fixed scale bounds ascending when one or both configured bounds fall outside the observed data. (#28, PR #34)
- Preserved all 5-minute buckets across daylight-saving fallback. (#35, PR #38)
- Kept native 5-minute buckets while fixing their axis ticks, row-start labels, and minute-precision tooltips. (#19, #29, PR #41)
- Parsed exact `YYYY-MM-DD` range boundaries at local midnight instead of UTC midnight. (#29, PR #41)
- Matched hourly height estimates to rendered local calendar-day rows, including rolling windows and 25-hour daylight-saving fallback days. (#36, PR #41)
- Preserved useful statistics failure and missing-data details when `provider: auto` falls back to raw history. (#26, PR #42)
- Prevented very large fixed scale bounds from collapsing to a zero-width color range. (#37, PR #39)
- Updated the development build toolchain to Vite 8.0.16. Card data and configuration formats are unchanged. (PR #40)
- Updated CI actions and development dependencies, isolated main-push concurrency, and stabilized the history aggregation test fixture. (PRs #9, #10, #12, #13, #14, #33, and #43)

## 0.1.3

- Made tile value labels degrade to compact whole-number labels on narrower cards instead of disappearing while the `123` toggle is active.

## 0.1.2

- Added optional per-cell value labels with `tiles.show_values`.
- Added visual editor controls for tile values, including an optional on-card `123` toggle button.
- Reserved larger cells when labels are enabled or when the on-card value toggle is available.

## 0.1.1

- Added visual editor controls for per-entity display aliases.
- Added clearer labels and helper text for scale preset, fixed min/max, display unit, sensitivity, and outlier clipping.

## 0.1.0

- Initial public release candidate.
- Numeric single-entity and multi-entity heatmaps for Home Assistant recorder statistics.
- Short raw-history fallback with caps and warnings.
- Canvas renderer with axes, legend, summary labels, tooltip, keyboard more-info, and first-pass accessibility affordances.
- Fixed-day and rolling time ranges, observed-window auto-scaling, sensitivity tuning, and outlier clipping.
- Lazy loading, duplicate in-flight request suppression, shared request queue, and configurable refresh interval for dashboard safety.
- Home Assistant sections grid sizing support and a graphical editor for common card setup.
