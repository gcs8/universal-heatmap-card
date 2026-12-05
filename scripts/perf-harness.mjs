#!/usr/bin/env node

import { performance } from "node:perf_hooks";
import { generateBucketWindows, statisticsRowsToBuckets } from "../src/data/buckets.ts";
import { fitCanvasColumns, placeBucketsOnGrid, rowLabelWidthForInterval } from "../src/layout.ts";
import { buildScale, colorForValue } from "../src/scale.ts";

const stress = process.argv.includes("--stress");
const maxCells = 5000;

const cases = [
  { name: "14d hourly", cells: 14 * 24, interval: "hour", iterations: 300, budgetP95Ms: 2.5 },
  { name: "90d hourly", cells: 90 * 24, interval: "hour", iterations: 140, budgetP95Ms: 8 },
  { name: "default max cells", cells: maxCells, interval: "5minute", iterations: 80, budgetP95Ms: 18 },
];

if (stress) {
  cases.push(
    { name: "30d five-minute", cells: 30 * 24 * 12, interval: "5minute", iterations: 40, budgetP95Ms: 35 },
    { name: "60d five-minute", cells: 60 * 24 * 12, interval: "5minute", iterations: 20, budgetP95Ms: 70 },
  );
}

const rows = cases.flatMap(runCase);
console.table(
  rows.map((row) => ({
    case: row.name,
    stage: row.stage,
    cells: row.cells,
    median_ms: round(row.medianMs),
    p95_ms: round(row.p95Ms),
    budget_ms: row.budgetP95Ms,
    checksum: row.checksum,
  })),
);

const failures = rows.filter((row) => row.p95Ms > row.budgetP95Ms);
if (failures.length > 0) {
  for (const failure of failures) {
    console.error(
      `Perf budget exceeded: ${failure.name} ${failure.stage} p95 ${round(failure.p95Ms)} ms > ${failure.budgetP95Ms} ms`,
    );
  }
  process.exitCode = 1;
} else {
  console.log("Perf harness passed. Timed bucket processing, scale and grid layout on synthetic recorder rows.");
}

if (!stress) {
  console.log("Run npm run perf:stress for larger grids that exceed the default card guardrail.");
}

function runCase(testCase) {
  const { cells, interval } = testCase;
  const stepMs = interval === "hour" ? 3_600_000 : 300_000;
  const start = new Date(2026, 0, 1);
  const range = { start, end: new Date(start.getTime() + cells * stepMs) };
  const rows = Array.from({ length: cells }, (_, index) => {
    const hours = (index * stepMs) / 3_600_000;
    const dayWave = Math.sin((hours / 24) * Math.PI * 2) * 35;
    const weekWave = Math.sin((hours / (24 * 7)) * Math.PI * 2) * 80;
    const spike = index % 397 === 0 ? 250 : 0;
    return {
      start: start.getTime() + index * stepMs,
      mean: 1200 + dayWave + weekWave + spike + (index % 17) * 4,
    };
  });

  const loadBuckets = () => statisticsRowsToBuckets(
    generateBucketWindows(range, interval), rows, "mean", "empty",
  );
  const buckets = loadBuckets();
  return [
    measure(testCase, "recorder", () => {
      const loaded = loadBuckets();
      return loaded.length + Math.round(loaded.at(-1).value);
    }),
    measure(testCase, "redraw", (iteration) => render(buckets, interval, iteration)),
  ];
}

function measure(testCase, stage, run) {
  for (let iteration = 0; iteration < 10; iteration++) {
    run(iteration);
  }

  const times = [];
  let checksum = 0;
  for (let iteration = 0; iteration < testCase.iterations; iteration++) {
    const started = performance.now();
    checksum += run(iteration);
    times.push(performance.now() - started);
  }

  times.sort((a, b) => a - b);
  return {
    ...testCase,
    stage,
    medianMs: times[Math.floor(times.length / 2)],
    p95Ms: times[Math.ceil(times.length * 0.95) - 1],
    checksum: checksum % 100000,
  };
}

function render(buckets, interval, iteration) {
  const scale = buildScale(buckets, { sensitivity: [1.35, 0.75, 1][iteration % 3] });
  const grid = placeBucketsOnGrid(buckets, interval);
  const fit = fitCanvasColumns({
    width: 820,
    cols: grid.cols,
    interval,
    labelWidth: rowLabelWidthForInterval(interval),
    reserveValues: false,
  });

  let checksum = grid.rows + fit.cell;
  for (const cell of grid.cells) {
    const color = colorForValue(buckets[cell.index].value, scale);
    checksum += color.charCodeAt(4) + color.length + cell.col;
  }
  return checksum;
}

function round(value) {
  return Math.round(value * 100) / 100;
}
