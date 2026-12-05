import { afterEach, describe, expect, it, vi } from "vitest";
import {
  heatmapRequestQueueState,
  resetHeatmapRequestQueueForTests,
  scheduleHeatmapRequest,
} from "../src/data/request-queue";

afterEach(resetHeatmapRequestQueueForTests);

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("scheduleHeatmapRequest", () => {
  it("limits concurrent heatmap requests", async () => {
    const started: number[] = [];
    const resolvers: Array<() => void> = [];

    const requests = [0, 1, 2, 3].map((index) =>
      scheduleHeatmapRequest(
        async () => {
          started.push(index);
          await new Promise<void>((resolve) => resolvers.push(resolve));
          return index;
        },
        { maxConcurrent: 2 },
      ),
    );

    await tick();
    expect(started).toEqual([0, 1]);

    resolvers.shift()?.();
    await tick();
    expect(started).toEqual([0, 1, 2]);

    resolvers.shift()?.();
    await tick();
    expect(started).toEqual([0, 1, 2, 3]);

    resolvers.shift()?.();
    resolvers.shift()?.();
    await expect(Promise.all(requests)).resolves.toEqual([0, 1, 2, 3]);
  });

  it("fills every available slot after admitting a stricter head", async () => {
    resetHeatmapRequestQueueForTests();
    const first = Promise.withResolvers<void>();
    const batch = Promise.withResolvers<void>();
    const blocker = scheduleHeatmapRequest(() => first.promise);
    const started: number[] = [];
    const pending = [1, 3, 3, 3].map((limit, index) => scheduleHeatmapRequest(async () => {
      started.push(index);
      await batch.promise;
    }, { maxConcurrent: limit }));

    await tick();
    expect(started).toEqual([]);
    first.resolve();
    await tick();
    expect(started).toEqual([0, 1, 2]);
    expect(heatmapRequestQueueState()).toMatchObject({ active: 3, queued: 1 });
    batch.resolve();
    await Promise.all([blocker, ...pending]);
    expect(started).toEqual([0, 1, 2, 3]);
  });

  it.each(["onQueued", "onStart"])("continues processing when %s throws", async (callback) => {
    resetHeatmapRequestQueueForTests();
    const observer = vi.fn(() => { throw new Error("observer failed"); });
    const task = vi.fn(async () => 1);
    const first = scheduleHeatmapRequest(task, { maxConcurrent: 1, [callback]: observer });
    const next = scheduleHeatmapRequest(async () => 2, { maxConcurrent: 1 });
    await expect(first).resolves.toBe(1);
    await expect(next).resolves.toBe(2);
    await tick();
    expect(observer).toHaveBeenCalledOnce();
    expect(task).toHaveBeenCalledOnce();
    expect(heatmapRequestQueueState()).toMatchObject({ active: 0, queued: 0 });
  });

  it("skips a cancelled head before checking its concurrency limit", async () => {
    resetHeatmapRequestQueueForTests();
    const gate = Promise.withResolvers<void>();
    const blocker = scheduleHeatmapRequest(() => gate.promise);
    let cancelled = false;
    const task = vi.fn(async () => 1);
    const onStart = vi.fn();
    const stale = scheduleHeatmapRequest(task, { maxConcurrent: 1, isCancelled: () => cancelled, onStart });
    const rejected = expect(stale).rejects.toMatchObject({ name: "AbortError" });
    cancelled = true;
    const next = scheduleHeatmapRequest(async () => 2, { maxConcurrent: 2 });

    await tick();
    expect(task).not.toHaveBeenCalled();
    expect(onStart).not.toHaveBeenCalled();
    expect(heatmapRequestQueueState()).toMatchObject({ active: 1, queued: 0 });
    gate.resolve();
    await Promise.all([blocker, rejected, expect(next).resolves.toBe(2)]);
  });

  it("isolates a new generation from an older completion", async () => {
    resetHeatmapRequestQueueForTests();
    const oldGate = Promise.withResolvers<void>();
    const old = scheduleHeatmapRequest(() => oldGate.promise);
    const staleTask = vi.fn(async () => 1);
    const stale = scheduleHeatmapRequest(staleTask, { maxConcurrent: 1 });
    const rejected = expect(stale).rejects.toMatchObject({ name: "AbortError" });
    await tick();
    resetHeatmapRequestQueueForTests();
    await rejected;
    expect(staleTask).not.toHaveBeenCalled();
    const newGate = Promise.withResolvers<void>();
    const current = scheduleHeatmapRequest(() => newGate.promise, { maxConcurrent: 1 });
    const task = vi.fn(async () => 2);
    const queued = scheduleHeatmapRequest(task, { maxConcurrent: 1 });

    oldGate.resolve();
    await old;
    await tick();
    expect(task).not.toHaveBeenCalled();
    expect(heatmapRequestQueueState()).toMatchObject({ active: 1, queued: 1 });
    newGate.resolve();
    await Promise.all([current, queued]);
    await tick();
    expect(heatmapRequestQueueState()).toMatchObject({ active: 0, queued: 0 });
  });
});
