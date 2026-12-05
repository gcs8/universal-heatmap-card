import { calculateRange, estimateCellCountForRange } from "../config";
import type {
  BucketValue,
  DateRange,
  HistoryStateRow,
  HomeAssistant,
  NormalizedConfig,
  NormalizedEntityConfig,
  ProviderResult,
  StatisticsRow,
} from "../types";
import {
  applyMissingMode,
  emptyBuckets,
  generateBucketWindows,
  HISTORY_BUCKET_VALUES,
  historyRowsToBuckets,
  statisticsPeriodForInterval,
  statisticsRowsToBuckets,
  statisticsTypeForValue,
} from "./buckets";

type StatisticsResponse = Record<string, StatisticsRow[]>;
type HistoryResponse = HistoryStateRow[][];

class ResponseShapeError extends Error {}

export async function fetchHeatmapBuckets(
  hass: HomeAssistant,
  config: NormalizedConfig,
  entity: NormalizedEntityConfig,
): Promise<ProviderResult> {
  const now = Date.now();
  const fetchTime = new Date(now);
  const maxCells = config.data.max_cells;
  const range = calculateRange(config.range, fetchTime);
  const cellCount = estimateCellCountForRange(range, config.bucket.interval);
  const windows = cellCount > maxCells ? null : generateBucketWindows(range, config.bucket.interval, maxCells);
  if (windows === null) {
    return {
      source: "current",
      buckets: [],
      warning: `This heatmap exceeds data.max_cells (${maxCells}). Reduce the range or raise the cell limit.`,
    };
  }

  const provider = config.data.provider;
  const canUseStatistics = statisticsTypeForValue(config.bucket.value) !== null;
  let statisticsFallbackReason: string | undefined;

  if ((provider === "auto" || provider === "statistics") && canUseStatistics) {
    try {
      const unfilledBuckets = await fetchStatisticsBuckets(hass, config, entity, windows, range);
      const hasUsableStatistics = unfilledBuckets.some((bucket) => bucket.value !== null);
      if (hasUsableStatistics || provider === "statistics") {
        return {
          source: "statistics",
          buckets: applyMissingMode(unfilledBuckets, config.missing.mode, now),
        };
      }
      statisticsFallbackReason =
        `No ${config.bucket.value} statistics were available for ${entity.entity}.`;
    } catch (error) {
      const warning =
        error instanceof ResponseShapeError
          ? error.message
          : "Statistics query failed.";
      if (provider === "statistics") {
        return {
          source: "statistics",
          buckets: emptyBuckets(windows, "statistics"),
          warning,
        };
      }
      statisticsFallbackReason = warning;
    }
  }

  if ((provider === "auto" || provider === "history") && HISTORY_BUCKET_VALUES.includes(config.bucket.value)) {
    const history = await fetchHistoryBuckets(
      hass,
      config,
      entity,
      windows,
      range,
      now,
    );
    if (statisticsFallbackReason) {
      return {
        ...history,
        warning: history.warning
          ? `${statisticsFallbackReason} ${history.warning}`
          : `${statisticsFallbackReason} Showing raw history instead.`,
      };
    }
    return history;
  }

  return {
    source: "current",
    buckets: emptyBuckets(windows, "current"),
    warning: "No supported data provider is available for this bucket value yet.",
  };
}

async function fetchStatisticsBuckets(
  hass: HomeAssistant,
  config: NormalizedConfig,
  entity: NormalizedEntityConfig,
  windows: Array<{ start: Date; end: Date }>,
  range: DateRange,
): Promise<BucketValue[]> {
  const statType = statisticsTypeForValue(config.bucket.value);
  if (!statType) {
    return emptyBuckets(windows, "statistics");
  }

  const response = await hass.callWS<StatisticsResponse>({
    type: "recorder/statistics_during_period",
    start_time: (windows[0]?.start ?? range.start).toISOString(),
    end_time: range.end.toISOString(),
    statistic_ids: [entity.entity],
    period: statisticsPeriodForInterval(config.bucket.interval),
    types: [statType],
  });
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new ResponseShapeError("Invalid statistics response.");
  }
  const rows = Object.hasOwn(response, entity.entity) ? response[entity.entity] : [];
  if (!Array.isArray(rows)) throw new ResponseShapeError("Invalid statistics response.");
  return statisticsRowsToBuckets(windows, rows, config.bucket.value, "empty");
}

async function fetchHistoryBuckets(
  hass: HomeAssistant,
  config: NormalizedConfig,
  entity: NormalizedEntityConfig,
  windows: Array<{ start: Date; end: Date }>,
  range: DateRange,
  now: number,
): Promise<ProviderResult> {
  const hours = (range.end.getTime() - range.start.getTime()) / 3_600_000;

  if (!hass.callApi) {
    return {
      source: "history",
      buckets: emptyBuckets(windows, "history"),
      warning: "This Home Assistant object does not expose callApi for history fallback.",
    };
  }

  if (hours > config.data.raw_history_hours) {
    return {
      source: "history",
      buckets: emptyBuckets(windows, "history"),
      warning: `This window spans ${hours} elapsed hours, over data.raw_history_hours (${config.data.raw_history_hours}). Use recorder statistics, reduce the range, or explicitly raise the cap.`,
    };
  }

  try {
    // hass.callApi serializes its parameters argument into the request body for
    // every HTTP method, and fetch() rejects GET requests that carry a body, so
    // the history query must be encoded into the path instead.
    const query = new URLSearchParams({
      end_time: range.end.toISOString(),
      filter_entity_id: entity.entity,
    });
    const response = await hass.callApi<HistoryResponse>(
      "GET",
      `history/period/${range.start.toISOString()}?${query.toString()}&minimal_response&no_attributes`,
    );
    if (!Array.isArray(response) || !response.every(Array.isArray)) {
      return {
        source: "history",
        buckets: emptyBuckets(windows, "history"),
        warning: "Invalid history response.",
      };
    }
    const rows = response.flat();
    return {
      source: "history",
      buckets: historyRowsToBuckets(windows, rows, config.bucket.value, config.missing.mode, now),
    };
  } catch {
    return {
      source: "history",
      buckets: emptyBuckets(windows, "history"),
      warning: "History fallback failed.",
    };
  }
}
