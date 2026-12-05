export interface HeatmapRequestQueueState {
  active: number;
  queued: number;
  maxConcurrent: number;
}

interface QueueOptions {
  maxConcurrent?: number;
  isCancelled?: () => boolean;
  onQueued?: (state: HeatmapRequestQueueState) => void;
  onStart?: (state: HeatmapRequestQueueState) => void;
}

interface QueueItem<T> {
  task: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
  options: QueueOptions & { maxConcurrent: number };
}

const DEFAULT_MAX_CONCURRENT = 2;
const HARD_MAX_CONCURRENT = 8;

let activeRequests = 0;
let generation = 0;
const queue: Array<QueueItem<unknown>> = [];

export function scheduleHeatmapRequest<T>(
  task: () => Promise<T>,
  options: QueueOptions = {},
): Promise<T> {
  const normalizedOptions = {
    ...options,
    maxConcurrent: normalizeMaxConcurrent(options.maxConcurrent),
  };

  return new Promise<T>((resolve, reject) => {
    queue.push({
      task,
      resolve,
      reject,
      options: normalizedOptions,
    } as QueueItem<unknown>);
    notifyObserver(normalizedOptions.onQueued, normalizedOptions.maxConcurrent);
    pumpQueue();
  });
}

export function heatmapRequestQueueState(maxConcurrent = DEFAULT_MAX_CONCURRENT): HeatmapRequestQueueState {
  return queueState(normalizeMaxConcurrent(maxConcurrent));
}

export function normalizeMaxConcurrent(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_MAX_CONCURRENT;
  }
  return Math.min(HARD_MAX_CONCURRENT, Math.max(1, Math.floor(value)));
}

export function resetHeatmapRequestQueueForTests(): void {
  generation += 1;
  activeRequests = 0;
  for (const item of queue.splice(0)) {
    item.reject(new DOMException("Request queue reset.", "AbortError"));
  }
}

function notifyObserver(
  observer: QueueOptions["onQueued"],
  maxConcurrent: number,
): void {
  try {
    observer?.(queueState(maxConcurrent));
  } catch {
    // Diagnostic observers are independent of task execution.
  }
}

function pumpQueue(): void {
  let next: QueueItem<unknown> | undefined;
  while ((next = queue[0])) {
    try {
      if (next.options.isCancelled?.()) {
        throw new DOMException("Heatmap request cancelled.", "AbortError");
      }
    } catch (error) {
      queue.shift();
      next.reject(error);
      continue;
    }
    if (activeRequests >= next.options.maxConcurrent) {
      break;
    }

    queue.shift();
    startRequest(next);
  }
}

function startRequest(item: QueueItem<unknown>): void {
  const startedIn = generation;
  activeRequests += 1;
  notifyObserver(item.options.onStart, item.options.maxConcurrent);
  Promise.resolve()
    .then(item.task)
    .then(item.resolve, item.reject)
    .finally(() => {
      if (startedIn === generation) {
        activeRequests -= 1;
        pumpQueue();
      }
    });
}

function queueState(maxConcurrent: number): HeatmapRequestQueueState {
  return {
    active: activeRequests,
    queued: queue.length,
    maxConcurrent,
  };
}
