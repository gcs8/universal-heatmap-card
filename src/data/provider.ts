import { calculateRange, estimateCellCount } from "../config";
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
  historyRowsToBuckets,
  statisticsPeriodForInterval,
  statisticsRowsToBuckets,
  statisticsTypeForValue,
} from "./buckets";

type StatisticsResponse = Record<string, StatisticsRow[]>;
type HistoryResponse = HistoryStateRow[][];

export async function fetchHeatmapBuckets(
  hass: HomeAssistant,
  config: NormalizedConfig,
  entity: NormalizedEntityConfig,
): Promise<ProviderResult> {
  const now = Date.now();
  const fetchTime = new Date(now);
  const cellCount = estimateCellCount(config, fetchTime);
  const range = calculateRange(config.range, fetchTime);
  const windows = generateBucketWindows(range, config.bucket.interval);

  if (cellCount > config.data.max_cells) {
    return {
      source: "current",
      buckets: emptyBuckets(windows, "current"),
      warning: `This heatmap would render ${cellCount.toLocaleString()} cells. Raise data.max_cells to load it.`,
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
      if (provider === "statistics") {
        return {
          source: "statistics",
          buckets: emptyBuckets(windows, "statistics"),
          warning: messageFromError(error, "Statistics query failed."),
        };
      }
      statisticsFallbackReason = "Statistics query failed.";
    }
  }

  if (provider === "auto" || provider === "history") {
    const history = await fetchHistoryBuckets(
      hass,
      config,
      entity,
      windows,
      range,
      now,
      statisticsFallbackReason !== undefined,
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
    start_time: range.start.toISOString(),
    end_time: range.end.toISOString(),
    statistic_ids: [entity.entity],
    period: statisticsPeriodForInterval(config.bucket.interval),
    types: [statType],
  });
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("Invalid statistics response.");
  }
  const rows = Object.hasOwn(response, entity.entity) ? response[entity.entity] : [];
  if (!Array.isArray(rows)) throw new Error("Invalid statistics response.");
  return statisticsRowsToBuckets(windows, rows, config.bucket.value, "empty");
}

async function fetchHistoryBuckets(
  hass: HomeAssistant,
  config: NormalizedConfig,
  entity: NormalizedEntityConfig,
  windows: Array<{ start: Date; end: Date }>,
  range: DateRange,
  now: number,
  hideFailureDetails = false,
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
      throw new Error("Invalid history response.");
    }
    const rows = response.flat();
    return {
      source: "history",
      buckets: historyRowsToBuckets(windows, rows, config.bucket.value, config.missing.mode, now),
    };
  } catch (error) {
    return {
      source: "history",
      buckets: emptyBuckets(windows, "history"),
      warning: hideFailureDetails
        ? "History fallback failed."
        : messageFromError(error, "History fallback failed."),
    };
  }
}

function messageFromError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

